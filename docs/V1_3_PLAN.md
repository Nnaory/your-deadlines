# V1.3 Plan

The plan for v1.3: **sign-in with Google** and the **Android app (APK)**. Written from the owner's answers on 2026-12-20. Status marks follow `TASK.md`. Ideas for later versions are in `FUTURE.md`. The landing page, the admin dashboard, and release messages through the admin dashboard are v1.4 (`FUTURE.md` section 8b), not part of this plan.

Items marked **(agent)** were proposed by the agent and accepted by the owner ("agree with your suggestion"). Items marked **[?]** need the owner's decision before the work on them starts. The marks stay in the text so the reason for each decision can be found.

## 1. Order of work

One task at a time, then owner review (`ROADMAP.md` section 13). Every migration needs the owner's approval before it is applied; back up first (`.backup/`).

1. **Google sign-in** (auth change, riskiest, tested alone).
2. **PWA** (manifest, icons, minimal service worker). Useful without the APK and a requirement for it.
3. **APK** (Trusted Web Activity), released from GitHub.
4. **Docs, README, release** (tag `v1.3.0`).

Reason for the order (owner agreed): Google sign-in changes authentication and possibly data, so it is tested alone. The PWA is useful on its own and is required for the TWA. The APK comes last because Google sign-in is already tested in Chrome by then, and the TWA uses Chrome.

Each task ends with `typecheck`, `lint`, `i18n:check`, `build`, and where the database changes, `db:push`, `db:types`, and `db:check`. Every new text exists in English and Indonesian. Accessibility is part of done (`AGENTS.md`).

---

## 2. Google sign-in (task 1)

### 2.1 What the user gets

- A "Continue with Google" button on `/login` and `/signup` (both languages, visible focus, 44 px target, a Google "G" mark that is not the only label).
- A new user who comes through Google goes to `/semesters/new`, like a new email sign-up. An existing user goes to the dashboard.
- Settings gets a section "Sign-in methods": which methods are connected (email and password, Google), and "Connect Google" for an email account. It does not offer "create a password" for a Google-only account (owner's decision A3, see `FUTURE.md` section 10).
- No new permissions: scopes `openid email profile` only (decision A4).

### 2.2 Decisions

| # | Decision | Status |
|---|---|---|
| A1 | Link a Google sign-in to an existing email account only when that account's email is verified. For an old account that is not verified, ask for the password first and link from Settings ("Connect Google"). | decided, **but see risk 2.3** |
| A2 | Delete account and reset account for an account without a password: confirm by typing the email, and require a recent sign-in. If the sign-in is older than the limit (proposed 10 minutes), ask the user to sign in again with Google first. An account that has a password keeps the email and password dialog. | decided (agent), details in 2.5 |
| A3 | No "create a password" for Google-only accounts. Added to the mini future plan (`FUTURE.md` section 10). | decided by the owner |
| A4 | Take name and photo from Google only to fill an empty profile name. Do not copy the photo into Storage. No scopes beyond `openid email profile`. | decided |
| A5 | Button on the login and sign-up pages, two languages. | decided |
| A6 | The owner creates the OAuth client in Google Cloud Console; the agent writes the guide (section 2.6). | decided |

About A4: the name is copied once, into `profiles` only when the name is empty, and never overwritten later. The photo is not imported, because the profile photo is an object in the private `avatars` bucket with the rule "delete the old object on replace or remove" (`AGENTS.md`). Importing would add a second source of photos with the same rule.

### 2.3 Risk: the email is not really verified

Email confirmation has been **off** since v1.1 (`enable_confirmations = false`), so anyone can create an account with any email address, including one that is not theirs. Supabase links a new OAuth identity automatically to an existing user with the same email (official docs, "How Auth links identities"). There is no switch for turning automatic linking off. The docs say Auth removes other unconfirmed identities when it links, but with confirmation off it is **not known** whether the project treats the email of a password account as confirmed.

Possible attack if it does: a stranger signs up with the email `victim@gmail.com` and a password. The victim later signs in with Google using that address. Auth links Google to the stranger's account, and the stranger can still sign in with the password and see what the victim saves.

Because A1 depends on this, the first step of the task is a **spike** (a small experiment with temporary accounts, removed afterwards):

1. Create an email account with confirmation off, check `email_confirmed_at` and `identities` in the database.
2. Sign in with a Google account with the same email. Record what Auth does: link, refuse, create a second user, or remove the password identity.
3. Report the result to the owner.

Options after the spike, to be chosen by the owner **[?]**:

- **(a)** Auth already protects (it removes the unconfirmed password identity or refuses). Nothing more to build.
- **(b)** Auth links and the password stays. Close the gap with a database trigger or an auth hook that refuses linking to an account whose email was never confirmed by a real email, or with a sign-in check in the callback that signs the session out and shows a message. More work and more risk.
- **(c)** Turn email verification on first. This needs custom SMTP (`FUTURE.md` section 7) and is a bigger task, but it solves the cause. It would then move into v1.3.
- **(d)** Accept the risk for now, because the user base is tiny and the owner knows every user. Document it. Only for a short time, not for a public release.

Agent's proposal: do the spike, then choose (a) if it holds, otherwise (b) if it is small, otherwise (c). Do not choose (d) for a public release.

### 2.4 Work items

- [ ] 1.1 Spike (2.3) and the report. No code is kept except a note in this plan.
  - Result of step 1 (2026-12-21, temporary account, removed): with `enable_confirmations = false`, Auth sets `email_confirmed_at` at sign-up, but the `email` identity has `email_verified = false`. So the account counts as confirmed for Auth although nobody proved the address. Whether Auth then links a Google sign-in with the same email to it is still **not known**; step 2 needs the Google provider (task 1.2).
- [ ] 1.2 Owner creates the Google OAuth client with the guide (2.6). The agent enables the Google provider in `supabase/config.jsonc` (client ID and secret come from environment variables, never from the repo) and pushes with `npx supabase config push`. Redirect URLs: the production address, `http://localhost:3000`, and the callback `/auth/callback`.
- [ ] 1.3 Server action and button: `signInWithOAuth({ provider: "google" })` with the redirect to `/auth/callback` and the existing open-redirect guard on `next`. The callback already handles PKCE; extend it for the first sign-in (new user goes to `/semesters/new`).
- [ ] 1.4 The decision of 2.3 (a, b, c, or d) implemented.
- [ ] 1.5 Settings "Sign-in methods" (read from `user.identities`: `email` and `google`) with "Connect Google" through `linkIdentity` (needs `enable_manual_linking = true`, which is part of the config push).
- [ ] 1.6 Fill the empty profile name from Google (A4), once.
- [ ] 1.7 Delete account and reset account for an account without an `email` identity (2.5).
- [ ] 1.8 Migration only if needed (2.7).
- [ ] 1.9 Both languages. Checks: script checks for the pure parts (does the user have a password, the recent sign-in rule), `db:check` if the database changes, and a browser run (see 2.8).

### 2.5 Delete and reset account without a password

Today `src/lib/data/account.ts` checks the password with `passwordIsCorrect(email, password)`. A Google-only account has no password, so the dialog changes by account type:

- The account has an `email` identity: unchanged (email and password).
- The account has only `google`: the dialog asks for the email only (the user types it to confirm, and a mismatch keeps the button disabled, like today), and the server checks that the session is recent. If it is not, the dialog says "Sign in again with Google to continue" with a button that starts the Google flow and returns to Settings.
- Everything after the check is the same (remove the photo first, call the database function, sign out, clear cookies and browser data).
- "Recent" is decided on the server from the session, not from anything the browser sends. The limit is a constant (proposed 10 minutes).

Open detail **[?]** for the task: how the server reads the time of the last sign-in (the JWT `iat` is not enough if the token was refreshed; the session or the `last_sign_in_at` of the user is the likely source). Decide in the task after trying it.

### 2.6 Guide for the owner: create the Google OAuth client

The agent writes the final, tested version of this guide at the start of task 1.2. Outline:

1. Open Google Cloud Console and create a project (for example "Your Deadlines").
2. **OAuth consent screen:** choose "External", set the app name, the support email, and the developer email. Add the scopes `openid`, `email`, and `profile` (these are non-sensitive and need no Google review). Add the authorized domains (`supabase.co` and the production domain). Keep the status "Testing" and add test users while developing, then press "Publish app" for the public release (non-sensitive scopes publish without review).
3. **Credentials:** "Create credentials", "OAuth client ID", type "Web application". Under "Authorized redirect URIs" add `https://tpiettelfjsegmiekoyx.supabase.co/auth/v1/callback`. Under "Authorized JavaScript origins" add `https://your-deadlines.vercel.app` and `http://localhost:3000`.
4. Copy the client ID and the client secret. Give them to the agent only through `.env.local` (git-ignored) and the Supabase dashboard or `supabase config push` environment. Never paste the secret into code, chat logs, or docs.
5. Test with a Google account that is listed as a test user.

### 2.7 Database

Expected: no new table. Supabase keeps the identities itself. Possible changes, each needing the owner's approval first:

- A change to the `delete_my_account()` or `reset_my_data()` functions is **not** expected, because they work on the signed-in user and do not check the password; the password check is in the server action.
- The 2.3 option (b) may need a trigger or hook. That is decided after the spike.

### 2.8 Browser checks

With temporary accounts (Google test user and an email account), removed afterwards: new user through Google lands on `/semesters/new`; returning user lands on the dashboard; the callback with a bad `next` is refused; the two languages; keyboard and focus; axe on login, sign-up, and Settings; "Sign-in methods" shows the right state; "Connect Google" for an email account; delete and reset for a Google-only account (wrong email, stale session, correct); the account, its rows, and its photo object are gone afterwards; no console errors.

---

## 3. PWA (task 2)

Needed for the Android app and useful in Chrome on its own ("Install app").

### 3.1 Decisions

| # | Decision | Status |
|---|---|---|
| B2 | Manifest, icons (including maskable), splash colors, and a minimal service worker. The worker exists to satisfy the install rules and to show a simple offline page. **It never caches academic data, API responses, or pages of the signed-in workspace.** | decided |
| B3 | No notifications and no push in v1.3. They belong with a future "reminders" phase (a scheduled sender, a subscription table, and the user's permission). | decided |
| B5 | App name "Your Deadlines". Icons are derived from the existing logo (`src/icons/`, `src/app/icon.svg`, `src/app/apple-icon.png`). The source files in `src/icons/` stay untouched. | decided |

Why the worker does not cache data: the data lives in Supabase and must be fresh. Cached pages could show old data, or the data of the previous account on a shared device after sign-out.

### 3.2 Work items

- [ ] 2.1 `src/app/manifest.ts` (Next.js metadata route): name, short name, `start_url` (`/` or the dashboard route), `display: "standalone"`, `theme_color` and `background_color` from the design tokens, `lang`, and the icon list.
- [ ] 2.2 Icons derived from the logo: 192 and 512 px (`any`), 512 px `maskable` with the safe zone, and a monochrome version if the Android build wants one. Generated once and kept in the repo (`public/icons/`); the generation script, if any, is not run in the build.
- [ ] 2.3 Service worker `public/sw.js` registered from a small client component: handles only the offline fallback page (a static "You are offline" page in both languages, chosen by the cookie or the browser language) and does nothing for other requests. A short comment states the rule above.
- [ ] 2.4 Check that `src/proxy.ts` does not redirect the manifest, the icons, `sw.js`, or the offline page to `/login`. These must be public.
- [ ] 2.5 `theme-color` in the viewport metadata for light and dark. Check for a flash at start.
- [ ] 2.6 Check with Lighthouse (installable PWA) and in Chrome on the owner's Android phone ("Install app"). Check on a phone width: bottom nav, footer card, wall, and chat popup inside the standalone window (safe areas, no overlap with the system bars).
- [ ] 2.7 Text in both languages for the offline page. `docs/ARCHITECTURE.md` and `docs/DESIGN.md` get a short PWA note.

Cache Components note: the server must not read the clock, and every workspace page keeps its own `<Suspense>`. The PWA work adds no data reads.

---

## 4. Android app, APK (task 3)

### 4.1 Decisions

| # | Decision | Status |
|---|---|---|
| B1 | **Trusted Web Activity (TWA), built with Bubblewrap**, on top of the PWA. | decided |
| B4 | Distribute the APK directly from **GitHub Releases** (the owner wants the app on GitHub only, for small use). Play Store is not part of v1.3. | decided |
| B5 | Name "Your Deadlines", icon derived from the logo. | decided |
| B6 | The owner has an Android phone for testing, including Google sign-in. | confirmed |

Why a TWA and not Capacitor: Google blocks OAuth sign-in inside embedded WebViews (error `disallowed_useragent`). A Capacitor app uses a WebView, so Google sign-in could fail. A TWA runs the site in Chrome, so sign-in works as in the browser. The app is the same site, so each web release reaches the app without building a new APK. The limits: Chrome must be installed on the phone, and native features are limited. The app needs no native features in v1.3.

### 4.2 Work items

- [ ] 3.1 Install the tools for a local build (Node, JDK 17, Android command-line tools; Bubblewrap can download the last two). Record the exact versions in the README or here.
- [ ] 3.2 `twa-manifest.json` for Bubblewrap: package id (**[?]** the owner chooses, for example `app.vercel.your_deadlines` or a reverse domain the owner controls; it cannot change after the first release), host `your-deadlines.vercel.app`, name, launcher name, icons, theme colors, `start_url`, signing key path.
- [ ] 3.3 **Signing key.** Create the keystore. Keep it **outside the repository** (and out of Vercel). Back it up in two places (for example a password manager and an offline drive). Without it, installed apps cannot be updated. The keystore password is never written in code, docs, or logs. Add `*.keystore`, `*.jks`, and `android/` build output to `.gitignore` if the Android project is kept in the repo.
- [ ] 3.4 **Digital Asset Links.** Serve `/.well-known/assetlinks.json` with the package id and the SHA-256 fingerprint of the signing key. It must be public and return JSON without a redirect (check `src/proxy.ts`). Without it the app shows a browser address bar instead of full screen. The fingerprint is not a secret.
- [ ] 3.5 Build the signed APK, install it on the owner's phone (`adb install` or a file), and check: full screen (no address bar), start from the icon, splash color, sign-in with email, **sign-in with Google**, sign-out, the back button, opening external links (file links) in the browser, deep links such as `/files/[courseId]`, and the dark/light theme.
- [ ] 3.6 Update behaviour: the TWA loads the live site, so web updates need no new APK. A new APK is needed only for changes to the icon, name, colors, or package settings. Record this in the README.
- [ ] 3.7 Release: a GitHub Release `v1.3.0` with the APK attached, its SHA-256 checksum in the notes, and short install steps (allow installs from this source, open the file). The README gets an "Android" section with the download link and a note that the app is the web app in a TWA.
- [ ] 3.8 Document how to rebuild the APK (commands, where the keystore must be). Check that no secret is in the repository (`git grep` for the keystore password pattern and file types).

### 4.3 Things to watch

- Installing from a file needs the user to allow "install unknown apps". The README says so plainly.
- Google Play Protect may warn about an APK from outside the store. The README says what to do.
- If the keystore is lost, a new key means a new package id and users must reinstall. Back up first.
- TWA needs Chrome 72 or newer on the phone. Almost all current phones qualify.
- Small screens: the character card, the wall popup, and the chat popup were tested at 390 px in the browser. Test them again in the standalone window on the phone.

---

## 5. Docs, README, release (task 4)

- [ ] 4.1 README: "Sign in with Google", "Install on Android (APK)", and the updated list of scripts and environment variables (Google client ID and secret as Supabase settings; none on Vercel unless the callback needs them).
- [ ] 4.2 `docs/` updated where behavior changed: `FEATURES.md` (sign-in methods, delete and reset for Google-only accounts), `ARCHITECTURE.md` (PWA, TWA, auth flow), `DATABASE.md` (only if the database changed), `DESIGN.md` (sign-in button, Sign-in methods section, offline page), `TASK.md` (a v1.3 section like the v1.2 one), `AGENTS.md` (this plan in the table of documents).
- [ ] 4.3 `typecheck`, `lint`, `i18n:check`, `build`, `db:check`, and the script tests pass. Temporary accounts removed.
- [ ] 4.4 Push to `main` and tag `v1.3.0` only after the owner's go-ahead. Check the live site with a temporary account. Attach the APK to the GitHub Release.
- [ ] 4.5 The "What's new in v1.3" mailbox message is sent with `npm run mail:send` (the admin dashboard that replaces this comes in v1.4).

---

## 6. Open questions for the owner

1. **Spike result (2.3):** after it, choose option a, b, c, or d. This is the one real blocker.
2. **Package id (4.2, item 3.2):** the Android package id, permanent after the first release.
3. **Recent sign-in limit (2.5):** 10 minutes proposed. Say if you want another value.
4. **Production domain:** the app stays on `your-deadlines.vercel.app` for v1.3. If the owner plans a custom domain in v1.4 (landing page), the package id, `assetlinks.json`, the OAuth origins, and the TWA host would change. Decide whether to buy the domain before the APK, to avoid a second APK with a different host.

## 7. Not in v1.3

- Notifications and push (a later "reminders" phase).
- Play Store publication.
- A password for Google-only accounts (`FUTURE.md` section 10).
- Copying the Google profile photo into Storage.
- Landing page, admin dashboard, and release messages through the admin dashboard (v1.4).
- Own confirmation email and custom SMTP, unless the spike result makes option (c) necessary.

---

## 8. Decisions and results recorded during the work (2026-12-21)

- **Spike, step 1 (agent, temporary account, removed):** with `enable_confirmations = false`, Auth sets `email_confirmed_at` at sign-up, but the `email` identity has `email_verified = false`.
- **Spike, step 2 (owner, real Google accounts):** a Google sign-in with the same email goes into the same account (Auth links by itself); a Google account with a new email creates a new account. Option (a) of section 2.3 does not hold: the attack described there is possible.
- **Decision: option (b)** (the agent's proposal, accepted by the owner). `/auth/callback` with `flow=google` checks the identities right after the code exchange (`isRiskyAutoLink` in `src/lib/auth/sign-in-methods.ts`): an `email` identity whose `email_verified` is not `true`, and a `google` identity younger than 2 minutes. If so it removes the Google identity again (`unlinkIdentity`), ends the session, and sends the user to `/login?linkblocked=1` with the text "log in with your password, then press Connect Google in Settings" (decision A1). "Connect Google" in Settings uses `flow=link` and is not blocked. Not treated as a risk: a new Google user (no email identity), a Google identity that has been linked for a while, and an email that was verified (the future, if confirmation is turned on).
  - Cost: if a stranger registered someone's address first, the real owner cannot use Google with that address until the developer removes the squatter account. No data of the real owner is exposed.
  - Option (c), email verification with an own SMTP, stays the real fix (`FUTURE.md` section 7). The check above can stay as a second guard.
  - Known gap: if `unlinkIdentity` fails, the session still ends but the link stays. The next Google sign-in would then pass as an old link. The owner is told to watch for this in the live check.
- **Reset dialog text:** an account without a password sees "Your account and your Google sign-in stay" instead of "email and password stay" (owner: follow the agent's suggestion).
- **Recent sign-in limit:** stays 10 minutes (owner: follow the agent's suggestion).
- **Android package id (question 2):** `app.vercel.your_deadlines.twa`, the id that Bubblewrap derives from the host `your-deadlines.vercel.app`, so it matches the host of the app (owner: follow the agent's suggestion). Permanent after the first release.
- **Domain (question 4):** stays `your-deadlines.vercel.app`. A custom domain is a long-term idea only; the owner will decide much later. The APK, `assetlinks.json`, and the OAuth origins use the current host.
