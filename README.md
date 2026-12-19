# AEB Bashariyah App

Portal for Anjuman-e-Burhani (Austin) Umoor Mawarid Bashariyah. Members log in with the same account they use for the FMB and Clearance apps. Accounts can't be created here; members sign up through the FMB or Clearance app.

## Tech Stack

- **Frontend:** React 18, Apollo Client, React Router v6, react-hook-form
- **Backend:** Express, Apollo Server Express (GraphQL), Mongoose 8
- **Database:** MongoDB (two connections)
- **Auth:** JWT (30-day expiry), bcrypt password hashing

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
│       │   └── its/           ITS (Image Tool) page
│       └── utils/             PrivateRoute, auth helpers
│
├── server/
│   ├── server.js              Express + Apollo setup, port 3001
│   ├── config/connection.js   Two Mongoose connections (fmbDb, bashariyahDb)
│   ├── models/
│   │   ├── Member.js          Login accounts (fmbDb, shared)
│   │   └── User.js            Community profiles (fmbDb, shared)
│   ├── schemas/               typeDefs + resolvers
│   └── utils/auth.js          JWT sign/verify middleware
│
├── Procfile                   Heroku process definition
└── package.json               Root scripts (develop, build, install, heroku-postbuild)
```

## Databases

All databases live on the same Atlas cluster as the FMB and Clearance apps.

| Connection     | Env Var                  | Local (stage)      | Heroku (prod) | Collections          |
|----------------|--------------------------|--------------------|---------------|----------------------|
| `fmbDb`        | `MONGODB_URI_FMB`        | `fmb-stage`        | `fmb`         | `members`, `users`   |
| `bashariyahDb` | `MONGODB_URI_BASHARIYAH` | `bashariyah-stage` | `bashariyah`  | (app data, none yet) |

Logins are shared because `members` and `users` live in the FMB database. A password reset here changes the password for the FMB and Clearance apps too.

## Auth and Roles

- The JWT is stored in `localStorage` as `id_token` and sent as a `Bearer` token
- Roles are merged from `Member.roles` and `User.roles`
- Every page is open to any logged-in member; no roles are required yet
- `PrivateRoute` takes an optional `requiredRole` prop for role-gated pages later
- Each app signs its own tokens with its own `JWT_SECRET`, so you log in to each app separately with the same email and password

## GraphQL API

| Operation                                            | Type     | Auth | Description                     |
|------------------------------------------------------|----------|------|---------------------------------|
| `me`                                                 | Query    | Yes  | Current logged-in user info     |
| `login(email, password)`                             | Mutation | No   | Authenticate, returns JWT       |
| `resetPassword(its, hofIts, password)`               | Mutation | No   | Reset password (ITS + HOF check)|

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

## Deploying to Heroku

```bash
heroku create aeb-bashariyah-app
heroku config:set NODE_ENV=production \
  MONGODB_URI_FMB="mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/fmb" \
  MONGODB_URI_BASHARIYAH="mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/bashariyah" \
  JWT_SECRET="$(openssl rand -hex 32)"
git push heroku main
```

`heroku-postbuild` builds the React client. Express then serves `client/build` and redirects HTTP to HTTPS.

## Frontend Routes

| Path       | Component | Access        | Description              |
|------------|-----------|---------------|--------------------------|
| `/login`   | Login   | Public        | Log in                   |
| `/reset`   | Reset   | Public        | Password reset           |
| `/profile` | Profile | Authenticated | Logged-in member's name  |
| `/its`     | Its     | Authenticated | Image Tool (placeholder) |
