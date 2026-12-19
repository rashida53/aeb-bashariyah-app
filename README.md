# AEB Bashariyah App

Portal for Anjuman-e-Burhani (Austin) Umoor Mawarid Bashariyah. Members log in with the same account they use for the FMB and Clearance apps. Accounts can't be created here; members sign up through the FMB or Clearance app.

## Tech Stack

- **Frontend:** React 18, Apollo Client, React Router v6, react-hook-form
- **Backend:** Express, Apollo Server Express (GraphQL), Mongoose 8
- **Database:** MongoDB (two connections)
- **Auth:** JWT (30-day expiry), bcrypt password hashing
- **ITS photo tool:** MediaPipe FaceLandmarker and IMG.LY background removal in the browser; sharp, multer, helmet and express-rate-limit on the server

## Project Structure

```
├── client/                    React frontend (CRA)
│   └── src/
│       ├── App.js             Routes and Apollo provider
│       ├── App.css            Theme tokens (purple / orange / cream) and shared styles
│       ├── components/        Nav, Hamburger
│       ├── pages/
│       │   ├── user/          Login, Reset, GET_ME query
│       │   ├── profile/       Profile page (landing page after login)
│       │   ├── assign/        Assign page (HR_ADMIN): look up any household and set Niyaaz and Sabeel
│       │   └── its/           Image Tool: camera photo to ITS photo
│       │       ├── Its.js             Page flow: capture, checks, preview, download
│       │       ├── components/        CameraCapture (live preview, outline, hints)
│       │       └── lib/               faceCheck, backgroundRemoval, cropBox, imageUtils
│       └── utils/             PrivateRoute, auth helpers
│
├── server/
│   ├── server.js              Express + Apollo setup, port 3001
│   ├── config/connection.js   Two Mongoose connections (fmbDb, bashariyahDb)
│   ├── config/itsSpec.js      ITS photo rules, shared with the client via GET /api/its-spec
│   ├── routes/photo.js        GET /api/its-spec, POST /api/process-photo
│   ├── services/imagePipeline.js  Crop, grey background, resize, JPEG compression
│   ├── models/
│   │   ├── Member.js          Login accounts (fmbDb, shared)
│   │   ├── User.js            Community profiles (fmbDb, shared)
│   │   ├── Download.js        One record per ITS photo download: { _id, user } (bashariyahDb)
│   │   └── Profile.js         One record per household: { _id, user (unique), niyaaz: calendar | contribution | na, sabeel: full | partial | na } (bashariyahDb, collection `profile`)
│   ├── schemas/               typeDefs + resolvers
│   └── utils/auth.js          JWT sign/verify, GraphQL context and requireAuth middleware
│
├── Procfile                   Heroku process definition
└── package.json               Root scripts (develop, build, install, heroku-postbuild)
```

## Databases

All databases live on the same Atlas cluster as the FMB and Clearance apps.

| Connection     | Env Var                  | Local (stage)      | Heroku (prod) | Collections          |
|----------------|--------------------------|--------------------|---------------|----------------------|
| `fmbDb`        | `MONGODB_URI_FMB`        | `fmb-stage`        | `fmb`         | `members`, `users`   |
| `bashariyahDb` | `MONGODB_URI_BASHARIYAH` | `bashariyah-stage` | `bashariyah`  | `downloads`, `profile` |

Logins are shared because `members` and `users` live in the FMB database. A password reset here changes the password for the FMB and Clearance apps too.

## Auth and Roles

- The JWT is stored in `localStorage` as `id_token` and sent as a `Bearer` token
- Roles are merged from `Member.roles` and `User.roles`
- Most pages are open to any logged-in member. `/assign` and its API need `HR_ADMIN`, which the server re-checks from the database on every request
- `PrivateRoute` takes an optional `requiredRole` prop for role-gated pages later
- Each app signs its own tokens with its own `JWT_SECRET`, so you log in to each app separately with the same email and password

## GraphQL API

| Operation                                            | Type     | Auth | Description                     |
|------------------------------------------------------|----------|------|---------------------------------|
| `me`                                                 | Query    | Yes  | Current logged-in user info     |
| `login(email, password)`                             | Mutation | No   | Authenticate, returns JWT       |
| `resetPassword(its, hofIts, password)`               | Mutation | No   | Reset password (ITS + HOF check)|
| `mohallaMembers`                                     | Query    | Yes  | Active household names in the member's zone |
| `myMiqaatRsvps`                                      | Query    | Yes  | Last 10 past miqaats (newest first) with whether the household RSVP'd (adults + children > 0) |
| `recordDownload`                                     | Mutation | Yes  | Log an ITS photo download for the logged-in household |
| `myAssignments`                                      | Query    | Yes  | Logged-in household's Niyaaz and Sabeel (`na` if no record, `student` for Mohalla 9) |
| `assignUsers`                                        | Query    | `HR_ADMIN` | Active households outside Mohalla 9: id, name, HOF ITS, zone |
| `userAssignments(userId)`                            | Query    | `HR_ADMIN` | One household's Niyaaz and Sabeel |
| `setAssignments(userId, niyaaz, sabeel)`             | Mutation | `HR_ADMIN` | Create or update that household's `profile` record (refused for Mohalla 9) |

## ITS Photo Tool (`/photo`)

Turns a camera photo into an ITS passport photo, following the official instructions:
25 &times; 30 mm at 300 DPI (295 &times; 354 px), grey background, head and top of the shoulders (head about 70% of the photo height), color, full face, eyes open, facing the camera, at most 500 KB.

**In the browser** (so the server stays small):
1. Capture with the back camera by default (someone else takes the photo), with a button to switch to the front camera when the device has more than one. The live preview has a head-and-shoulders outline and live hints; only the front-camera preview is mirrored.
2. Downscale to 1280 px and reject black and white photos.
3. MediaPipe FaceLandmarker checks for exactly one face, both eyes open (eye aspect ratio), and head yaw, pitch and roll within limits.
4. IMG.LY removes the background (`isnet_fp16`). The first run downloads about 100 MB of model and runtime from `staticimgly.com`, which the browser then caches.
5. The crop is measured from the cut-out: from the top of the topi/rida to the chin is 70% of the photo height (`headHeightRatio`), with 7% space above (`headTopMarginRatio`) and the face centered, leaving room for the neck and top of the shoulders. The official wording ("Photo should cover 85% of HEAD") is ambiguous; read literally as 85% it leaves no room for shoulders, so tune these two values in `server/config/itsSpec.js` if ITS asks for tighter framing. Photos where the topi/rida touches the top edge, or the chin is near the bottom, are rejected with a retake hint.

**On the server** (`POST /api/process-photo`, login required, 20 requests per 15 minutes per IP):
1. multer reads the cut-out PNG into memory (10 MB limit, no disk writes).
2. sharp auto-orients, re-checks color, crops (padding with transparency where the crop runs past the edge), resizes with Lanczos3 and flattens onto `#D3D3D3`.
3. A binary search over JPEG quality 40&ndash;95 (mozjpeg, 7 tries) keeps the highest quality at or under 500 KB. The output carries no camera or GPS metadata, only the 300 DPI setting.
4. The response is JSON: a base64 JPEG plus width, height, size, quality, DPI and background color.

Spectacle glare, flash shadows and kurta/rida color can't be checked reliably by software, so the page shows them as a checklist.

All rules live in `server/config/itsSpec.js`. To cut the first-time download to about 56 MB, set `backgroundRemovalModel` to `isnet_quint8` there.

**Licenses:** `@imgly/background-removal` is AGPL-3.0, which requires the app's source to be available to its users. The repo is public. MediaPipe and sharp are Apache-2.0, and the rest is MIT.

**Testing locally:** the camera needs HTTPS or `localhost`, so test on a phone against the Heroku URL.

## Environment Variables

Copy `.env.example` to `server/.env` (gitignored). Locally it points at the stage databases, the same way the FMB and Clearance apps do:

```env
PORT=3001
MONGODB_URI_FMB=mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/fmb-stage
MONGODB_URI_BASHARIYAH=mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/bashariyah-stage
```

In production the server will not start unless `JWT_SECRET` is at least 32 characters.

## Getting Started

```bash
npm install          # installs root, server, and client
npm run develop      # server on :3001, client on :3000
```

- GraphQL at `http://localhost:3001/graphql`
- Health check at `http://localhost:3001/healthz`

All `.npmrc` files point at the public npm registry (`https://registry.npmjs.org/`).

### REST

| Route                      | Auth | Description                                   |
|----------------------------|------|-----------------------------------------------|
| `GET /api/its-spec`        | No   | ITS photo rules used by the client            |
| `POST /api/process-photo`  | Yes  | `photo` (PNG cut-out) + `cropBox` JSON &rarr; ITS JPEG |

## Deploying to Heroku

```bash
heroku create aeb-bashariyah-app
heroku config:set NODE_ENV=production \
  MONGODB_URI_FMB="mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/fmb" \
  MONGODB_URI_BASHARIYAH="mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/bashariyah" \
  JWT_SECRET="$(openssl rand -hex 32)"
git push heroku main
```

`heroku-postbuild` builds the React client. Express then serves `client/build` and redirects HTTP to HTTPS. In production, helmet sends a content security policy that allows only the CDNs the photo tool needs (`cdn.jsdelivr.net`, `storage.googleapis.com`, `staticimgly.com`) and Google Fonts. `.slugignore` leaves docs and the `.claude` folder out of the slug. Image work is in memory, and sharp runs with its cache off and one thread, so a Basic dyno is enough.

## Frontend Routes

| Path       | Component | Access        | Description              |
|------------|-----------|---------------|--------------------------|
| `/login`   | Login   | Public        | Log in                   |
| `/reset`   | Reset   | Public        | Password reset           |
| `/profile` | Profile | Authenticated | Logged-in member's name  |
| `/photo`   | Its     | Authenticated | Image Tool: camera photo to ITS photo (`/its` redirects here) |
| `/assign`  | Assign  | `HR_ADMIN`    | Set a household's Niyaaz (Calendar Host, Contributor, Inactive) and Sabeel (Full, Partial, Inactive). Mohalla 9 is always Student and is not listed |
