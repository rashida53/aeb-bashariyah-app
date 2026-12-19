---
name: aeb-new-app
description: Use when the user wants to create, scaffold, start or bootstrap a new Anjuman-e-Burhani (AEB) Austin community app, such as another app for one of the 12 Umoor (Mawarid Bashariyah, Maaliyah, Sehat, Talimiyah, and so on), next to aeb-austin-fmb, aeb-clearance-app and aeb-bashariyah-app. Covers the Express + Apollo GraphQL + Mongoose server, the React (CRA) client, login shared with the FMB and Clearance apps through the fmb-stage/fmb databases, a password reset flow, stage/prod database wiring, Heroku boilerplate, a theme taken from the Umoor's logo colors, and the public npm registry. Trigger on "new AEB app", "scaffold an app like bashariyah", "third/fourth app", "/aeb-new-app". Skip for adding features to an existing AEB app.
---

# Scaffold a new AEB app

This skill produces a new app in `~/personal/<slug>` with the same layout, text style and login as `aeb-bashariyah-app`, which was built from `aeb-clearance-app`. The bundled template in `assets/template/` is that app with its specific values replaced by placeholders. `scripts/scaffold.py` fills them in. Copying known-good files is faster and safer than rewriting them, so use the script and then adjust, rather than generating the files by hand.

## 1. Gather the inputs

First check what the user already said, then ask in one batch (AskUserQuestion) for anything missing:

| Input | Example | Notes |
|---|---|---|
| Folder / slug | `aeb-bashariyah-app` | If the user already made an empty folder with that name, scaffold into it. If they made an empty folder with a different name, use the name they asked for and delete their empty folder only after confirming it is empty. |
| Umoor name | `Mawarid Bashariyah` | Shown as "Umoor <name>" on login and "AeB <name>" in the menu. |
| Database name | `bashariyah` | Prod db is `<name>`, stage is `<name>-stage`, both on the same Atlas cluster as fmb. Ask whether the user has already created them. |
| Menu pages | `ITS\|/its\|Image Tool` | Profile (shows the member's full name) is always included and is the landing page. Each extra page is a placeholder showing only its heading. |
| Colors | logo image, or web search | See step 2. |

These defaults were the user's decisions for the last app. Confirm them rather than asking from scratch:
- **No account creation** in the new app. Members sign up in the FMB or Clearance app.
- **Password reset is included**, the same ITS + HOF ITS flow as Clearance.
- **No roles required**: any logged-in member can see every page. `PrivateRoute` still accepts `requiredRole` for later.
- **The user does the GitHub push.** Don't `git init`, commit or push.

## 2. Pick the colors

The user prefers colors taken from the Umoor's logo. If they share an image, sample its main colors. Otherwise run a web search for the logo. Searches have found nothing so far, so say so and ask for an image rather than guessing silently.

Five values are needed:
- `--primary`: menu bar, login background, buttons, headings. Use the logo's darkest strong color.
- `--primary-dark`: about 25% darker, for button hover text.
- `--accent`: borders, underlines, menu links on the primary color.
- `--accent-text`: a darker version of the accent, used for labels on white.
- `--bg`: the page background, a very light tint, for example the logo's cream.

Logo accents (orange, gold) are usually too light to read as text on white. Check them with `scripts/contrast.py <colors>` and darken `--accent-text` until it reaches at least 4.5:1. Last time, `#E9A951` was 2.05:1, so the labels used `#9A5B12` at 5.41:1.

## 3. Run the scaffold

```bash
python3 ~/personal/aeb-bashariyah-app/.claude/skills/aeb-new-app/scripts/scaffold.py \
  --dest ~/personal/<slug> --slug <slug> --db-name <db> \
  --umoor-name "<Umoor name>" \
  --page "ITS|/its|Image Tool" \
  --primary "#5E3F63" --primary-dark "#432B47" \
  --accent "#E9A951" --accent-text "#9A5B12" --bg "#FBF7F1" \
  --env-from ~/personal/aeb-clearance-app/server/.env
```

- The script refuses to write into a non-empty folder.
- `--env-from` reuses the cluster URI from an existing app to write `server/.env` (mode 600), pointing at `fmb-stage` and `<db>-stage`. That matches how FMB and Clearance connect to stage when run locally. It never prints the password. Don't print it either: mask it (`sed -E 's#(://[^:]+:)[^@]+@#\1****@#'`) whenever you show a URI.
- Pages can be repeated (`--page` more than once). Optional: `--title` for the README heading and `--favicon-letter`.
- The script warns if any `__PLACEHOLDER__` is left over.

## 4. Install from the public registry

The user's `~/.npmrc` points at HubSpot's npm registry. These are personal apps and must use public npm. Each `.npmrc` in the template already sets `registry=https://registry.npmjs.org/`. To be sure, also install with the user config switched off:

```bash
cd <dest>/server && npm install --userconfig /dev/null --registry https://registry.npmjs.org/ --no-audit --no-fund
cd <dest>/client && npm install --userconfig /dev/null --registry https://registry.npmjs.org/ --no-audit --no-fund   # ~1,300 packages; run in background
cd <dest> && npm install --userconfig /dev/null --no-audit --no-fund   # root (concurrently)
```

Install `server` and `client` explicitly. With npm 11, the root `npm install` did not run the `install` script that installs them. The client install takes a few minutes, and the user once thought it had hung, so run it in the background and tell them it's going.

Afterwards, confirm that every lockfile resolves from npmjs:
`grep -o '"resolved": "https://[^/]*' */package-lock.json package-lock.json | sort | uniq -c`

## 5. Verify

1. `npm run build --userconfig /dev/null` from the root should print "Compiled successfully". Fix any lint warnings, because CRA turns warnings into errors on CI.
2. Check that the database connects (this needs `server/.env`):
   ```bash
   cd <dest>/server && node -e "
   require('dotenv').config();
   const { fmbDb } = require('./config/connection');
   const { Member, User } = require('./models');
   fmbDb.asPromise().then(async () => { console.log(fmbDb.name, await Member.estimatedDocumentCount(), await User.estimatedDocumentCount()); process.exit(0); })
     .catch(e => { console.error(e.message); process.exit(1); });"
   ```
   `ECONNREFUSED 127.0.0.1:27017` means `server/.env` is missing, so the app fell back to a local Mongo.
3. Say plainly what was and wasn't tested, for example "login not tried in a browser".

## 6. Report back

Tell the user:
- the folder, the pages, and the colors with what each is used for
- that a password reset here changes the password in all the AEB apps, because they share the `members` collection
- the Heroku config vars to set, with the prod database names:
  ```bash
  heroku config:set NODE_ENV=production \
    MONGODB_URI_FMB="mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/fmb" \
    MONGODB_URI_<DB_UPPER>="mongodb+srv://<user>:<password>@cluster0.zlheiqf.mongodb.net/<db>" \
    JWT_SECRET="$(openssl rand -hex 32)"
  ```
  In production the server refuses to start unless `JWT_SECRET` is at least 32 characters.
- `npm run develop` to run it locally (server on 3001, client on 3000)

## What's in the template, and why

- **`bcryptjs` instead of `bcrypt`.** npm 11 blocks install scripts, so bcrypt's native binary never built and the server crashed on start. bcryptjs is pure JS and verifies the existing `$2b$` hashes that FMB and Clearance created.
- **Two Mongoose connections.** `fmbDb` holds the shared `Member` and `User` models. `<db>Db` is the app's own database, with no models yet. Add new models on `<db>Db`, never on `fmbDb`, unless the data really belongs to FMB.
- **Auth.** The `login`, `me` and `resetPassword` resolvers are copied from Clearance. JWTs last 30 days and use FMB's secret loading, which refuses to start in prod without a strong secret. Each app has its own secret, so members log in to each app separately with the same credentials.
- **Text style** matches Clearance: Merriweather headings, PT Sans body, uppercase bold labels, the same auth card, nav, hamburger and form classes. Only the color variables differ.
- **Heroku:** `Procfile`, `engines.node: 20.x`, `heroku-postbuild` builds the client, Express serves `client/build`, and HTTP redirects to HTTPS in production. `/healthz` reports whether the server is up.

To add a page later, follow `client/src/pages/profile/Profile.js`: render `<Nav />`, then a `.pageContainer`. Add a lazy import and a `<PrivateRoute>` route in `App.js`, and a link in both menus in `Nav.js`.

## Keeping the template current

If the user improves the Bashariyah app (or a newer one) and wants future apps to have that improvement, copy the changed file into `assets/template/` and put the placeholders back (`__APP_SLUG__`, `__UMOOR_NAME__`, `__DB_NAME__`, `__DB_KEY__`, `__DB_UPPER__`, `__COLOR_*__`). Then regenerate Bashariyah into the scratchpad and `diff -r` it against the real app. The only expected differences are the real app's own features, such as the ITS photo tool in `client/src/pages/its/` and `server/routes/photo.js`. Those stay out of the template.
