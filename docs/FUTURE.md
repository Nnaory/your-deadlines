# Future Plans (v1.3 and later)

Ideas the owner wants after the current release. They are recorded here so that nothing is lost. None of the items below is built. Each needs a design discussion and the owner's approval before any code (`ROADMAP.md` section 13, `ARCHITECTURE.md` section 14). The plan for v1.0 itself is in `V1_PLAN.md`.

The owner will add more future plans over time, in later updates. Add them to section 8 as they arrive.

**Status update (v1.2):** the v1.2 plan is in `V1_2_PLAN.md`. It takes over the AI chat (section 3), semester statistics (section 4), and the mailbox (section 6), and adds reset account, the schedule-attendance-files connection, and a character update. Those three sections stay below with their original discussion, marked as moved. The **Google Drive API (section 5) was removed from v1.2** by the owner and stays here as a future plan. New in this file: the v1.3 plans (section 8) and the admin dashboard (section 9).

**Earlier status update:** the v1.1 items (notes wall, Pomodoro timer, delete account, greeting footer card with an anime character) now have a full plan in `V1_1_PLAN.md`, which replaces the sketches in sections 1 and 2 below. Where they differ, `V1_1_PLAN.md` wins (for example the wall is a fixed-size board with one size for all notes, and the stored notes live in a folder manager inside the board instead of an area beside it). The v1.2 items are in section 3 and sections 4 and 5.

---

## 1. Interactive time-notes wall (planned for v1.1, see `V1_1_PLAN.md` section 5)

Owner's first idea, kept in full:

- Make an **interactive page for time notes**. Notes can be **pinned like on a wall** in the profile. It should feel like **paper that is stuck on a wall**.
- The **wall can be made wider**.
- The paper notes can be **"ditumpul" or cleared** ("dibersihkan"). The owner wrote "ditumpul", which was a typing slip: the word is **"ditumpuk"** (stacked or piled up), confirmed by the owner. Cleared means taken off the wall.
- There are **two modes: display and save (keep).**
  - **Save:** drag the paper to a **storage area** that sits **next to** the wall.
  - **Display:** drag the paper **onto the board** (the wall).

This builds on the time notes that exist since v1.0 (`notes` table, the "Time notes" section of the profile, the latest note on the dashboard).

Plan sketch (to be discussed):

- Data: each note gets a state (`displayed` or `stored`) and, when displayed, a position on the wall (x, y), a stacking order (z), and optionally a small rotation and a paper color. Probably new columns on `notes` (a migration, with owner approval). The wall width is a per-user setting.
- Interaction: drag and drop with the mouse and with touch (pointer events), snapping and keeping notes inside the wall, a wider wall that scrolls sideways, a clear way to move a note without dragging (buttons or keyboard: select a note, arrow keys to move, a key to send it to storage) so that it is usable without a mouse (WCAG 2.5.7 dragging alternative).
- Storage area: a list or drawer next to the wall; dragging a note there sets it to `stored` (it leaves the wall but is kept). Clearing a note permanently is a separate, confirmed action.
- The dashboard card keeps showing the newest note; open question: does it show the newest displayed note or the newest note overall?
- Mobile: the wall becomes a scrollable board; stored notes open as a bottom sheet.
- Performance and accessibility: positions are saved when a drag ends (not on every move), motion respects reduced-motion, and the notes keep a real reading order for screen readers.

Open points: the maximum wall size, paper styles (colors, tape, pins), whether notes can be resized, what "bersihkan" removes (from the wall only, or deleted for good).

Owner's later refinement (v1.1 plan): the wall is a **small card in the profile** (in the empty area on the right) that **expands** into a board with a **checked grid motif**. On it the user creates notes and drags them around. A **folder at the bottom right** is the storage and manager: a note dropped on the folder stays saved but is not drawn; to bring it back, open the folder, pick the note, and press "add to board". **All notes have the same size** (no resizing), but they **can be stacked** on each other. Rendering must stay light.

## 2. Pomodoro timer (planned for v1.1, see `V1_1_PLAN.md` section 2)

Owner's idea: a **Pomodoro timer for studying**. It is a **helper feature, not a main feature**, added "so there are a few more features".

Plan sketch (to be discussed):

- A small timer (for example 25 minutes of focus, 5 minutes of break, a longer break after four rounds), with start, pause, and reset, and a choice of lengths in Settings.
- Runs in the browser only; no database needed at first. Keeps correct time even if the tab is in the background (compute from timestamps, not from a counter) and survives a page refresh (state in `localStorage`).
- Where: a small widget (dashboard or a floating button) and/or a page of its own. Optionally pick a course or a deadline to study for (a label only; it must not create links between Schedule, Deadlines, and Files, see `FEATURES.md` section 12).
- A sound or a notification when a round ends; the notification permission is optional and asked only when the user turns it on.
- Optional later: a count of finished rounds per day, shown in the profile.
- Both languages (F2 of `V1_PLAN.md`). Accessible: the remaining time is announced at the end of a round, not every second.

Owner's later refinement (v1.1 plan): it is not a main feature, so it gets **no sidebar entry**. It is a **card at the bottom of the dashboard** and a section **"Other features" below the bio in the profile**.

## 3. AI question and answer (moved to v1.2, see `V1_2_PLAN.md` section 7)

Where the plan differs from the discussion below, `V1_2_PLAN.md` wins. Main changes: a compact snapshot in the prompt replaces function calling for the first version, the chat is a popup like the notes wall, 10 questions per day, off by default with an opt-in switch, and it refuses questions that are not about the app.

The v1.1 greeting card has a disabled **chat placeholder** with an anime character; this is where the AI will plug in (see `V1_1_PLAN.md` section 4). The character's emotions can then follow the answer.


Owner's idea, kept in full:

- **Let an AI answer questions from the user directly.** The AI can **read all the information in the user's course notes** (everything stored in the app). The user just asks, for example: **"What is my schedule tomorrow?"** or **"What assignment should I be doing right now?"**
- The owner wants to **discuss how the AI can find the information for a question in the database**.
- The easiest option, in the owner's view, is probably the **Google Gemini API**.

Discussion material (the agent's first thoughts, not decisions):

**How the AI can get the information.** Three common ways:

1. **Function calling (tools).** The AI is given a few safe functions such as "get the schedule between two dates", "list open deadlines", "get attendance of a course", and "list file links of a course". When the user asks "What is my schedule tomorrow?", the model asks the server to call the schedule function with tomorrow's date, the server runs it with the signed-in user's own database access (row-level security still applies), and the model writes the answer from the result. Precise, uses few tokens, and the model can only see what the functions return. This is the proposed way.
2. **Send a snapshot of the data in the prompt.** For one student the active semester is small (courses, schedule, deadlines, attendance, link titles). The server builds a compact summary and sends it with the question. Simplest to build, but all of it is sent to the provider on every question, and it grows with the data.
3. **Search by meaning (RAG, with embeddings).** Useful when there are many long free-text documents (notes, summaries). Probably too much for structured data like schedules and deadlines. It could matter later for the time notes.

**Using Google Gemini.** The key stays on the server and is never sent to the browser. A new server-side route calls the API; the free tier has rate and daily limits, so each user needs a daily question limit and the app must handle "limit reached" politely. Streaming the answer gives a faster feel. The model needs the current date, time, and time zone and the active semester in every request so words like "tomorrow" and "now" are right. Answers should follow the app language (F2 of `V1_PLAN.md`).

**Safety and privacy to decide:**

- What leaves the app: the user's schedule, deadlines, and notes are personal data sent to Google. The user should be told and should opt in (a switch in Settings, off by default). Check the provider's terms for the free tier (some free tiers may use the data to improve their models).
- Prompt injection: text that the user saved (a note, a link title, an imported calendar description) is data, not instructions. The functions return data only, and the model has no way to change anything.
- Read only at first: no creating, changing, or deleting data through the AI. Writing ("add a deadline") could come much later, with a confirmation step.
- Cost and abuse: per-user limits, a maximum question length, and no secrets in logs.
- Wrong answers: the AI can be wrong; the answer should show which items it used, with links to the pages.

**Questions for the owner:** read-only is enough at first? Is sending the data to Google acceptable (and with an opt-in)? Which questions matter most (schedule, deadlines, attendance, file links, notes)? A chat page, a small box on the dashboard, or both? Should answers be Indonesian and English following the app language?

## 4. Semester statistics (moved to v1.2, see `V1_2_PLAN.md` section 5)

The owner wrote a full specification (academic overview, course documentation, attendance, deadlines, activity, highlights) with a new sidebar entry. Where it differs from the sketch below, `V1_2_PLAN.md` wins.

Owner's request: **statistics of the semester**. Not designed yet. First thoughts for the discussion, not decisions:

- Read-only overview built from data that already exists: attendance rate per course and overall, deadlines finished on time or late, how the workload spreads over the weeks, summary progress, and (if the Pomodoro counter is kept) study rounds per day.
- Probably one page or a section of the profile, computed on the server from the active semester, with simple own-made charts (no chart library unless needed).
- It must not create links between Schedule, Deadlines, and Files (`FEATURES.md` section 12); it only reads and counts.
- Questions for the owner: which numbers matter most, one semester or a comparison between semesters, and whether it needs a stored history (for example when deadlines are deleted).

## 5. Google Drive API for the file manager (future, v1.x, needs a discussion)

**Status:** the owner removed this from v1.2. It may come in a later version.

Owner's request: connect the file manager to the **Google Drive API**. Today the app only stores external links (http/https) and never file contents (`AGENTS.md`, `FEATURES.md` section 8). This plan changes part of that rule, so it needs the owner's explicit approval first.

Questions and first thoughts:

- What the user gets: pick files and folders from their own Drive instead of pasting links, show the real file name, type, and last change, and keep the link valid.
- Permissions: ask for the narrowest scope (for example read-only metadata, or only files the user picks with the Google Picker). Never a full-Drive write scope.
- Tokens: Google OAuth refresh tokens are secrets. They would need encrypted storage (server only, row-level security, never in the browser) and a clear "disconnect" action that deletes them. Delete account (`V1_1_PLAN.md` section 3) must remove them too.
- Contents: the app still does not store file contents. Only metadata and the link.
- Google verification: sensitive scopes need an OAuth consent screen and may need Google's app review before public use.
- Fallback: the manual link field stays, for users who do not connect Google.

## 6. Mailbox (moved to v1.2, see `V1_2_PLAN.md` section 6)

Owner's answers: users cannot reply, no maintenance banner, no pictures, text only, marked as a message from the developer, and a deleted message is gone for good. Because of the last point the plan gives each user their own copy of a message instead of the shared-message design sketched below. `V1_2_PLAN.md` wins.

Owner's request: a **mailbox** in the app where each user receives information from the developer, for example **what's new** after an update, **maintenance announcements**, and other news. Each user can **delete messages** from their own mailbox.

First thoughts for the discussion, not decisions:

- Data: one table of messages written by the developer (title, body, kind such as update, maintenance, info; published time; optional end time for maintenance notes) and one table per user for what they did with a message (read, deleted). Deleting hides the message for that user only, so one message can be sent to everyone without copying it per user. Delete account removes the user's rows (cascade).
- Writing messages: not from the app at first. The developer adds them with SQL or a small script (no admin screen, no service key in the browser). Users can only read published messages and change their own read or deleted state (RLS).
- In the app: an envelope with an unread count (sidebar and the mobile More menu), a list with the newest first, a message view, mark as read, delete. Both languages: a message can have an English and an Indonesian text.
- Links with other v1.2 items: the character could mention new mail; a "what's new" message could open by itself once after a release.
- Questions for the owner: should users be able to reply (probably not at first)? Should a maintenance message also show as a banner on every page? Should deleted messages be gone for good or restorable?

## 7. Email verification with an own email (future, v1.x, needs a discussion)

Owner's decision before the v1.1 release: email verification is turned off for now and the own confirmation email is postponed. It is planned for a version after v1.2.

- Why it waits: the Supabase built-in sender only reaches members of the project team (about 2 emails an hour), and new free-tier projects cannot edit email templates without custom SMTP. Both need an SMTP provider.
- Already prepared (kept on purpose): `supabase/templates/confirmation.html` (app look, English and Indonesian), the `/auth/confirm` route (works on another device), the sign-up language in the user metadata, and commented `smtp` and `template` blocks in `supabase/config.jsonc`. Details and steps: `V1_1_PLAN.md` section 6.
- To turn it on: choose a provider (Brevo, Gmail SMTP, or Resend with an own domain), put the secrets in `.env.local` and on the server only, uncomment the blocks, set `enable_confirmations` back to `true`, run `npx supabase config push`, and test one real sign-up.
- While it is off: anyone can create an account with any email address, including one that is not theirs. Row-level security still keeps every account's data apart. Password reset by email is not offered either.

## 8. Plans for v1.3

Added by the owner with the v1.2 plan. **Decision update (2026-12-20, owner):** v1.3 now has two items, Google sign-in and the Android app. The landing page moved to v1.4 (section 8b). Both items need a discussion before any design or code; the discussion is open.

- **Android app (APK).** Build the web app as an Android application. Open points: the approach (a web wrapper such as a Trusted Web Activity or Capacitor, or a PWA first), how sign-in and the session behave inside it, notifications, how it is published (Play Store or a direct APK), the app icon and name, and what changes for the character and the notes wall on a small touch screen.
- **Sign-up and sign-in with Google.** Registration with a Google account. Open points: the Supabase Google provider and the OAuth consent screen, how it connects to existing email accounts (linking by the same email), what delete account and reset account do with it, and the password check that delete account asks for (a Google-only account has no password).

## 8b. Plans for v1.4

**Decision update (2026-12-20, owner):** v1.4 holds three items: the admin dashboard (section 9), the landing page, and sending version messages to the mailbox through the admin dashboard. Each needs a discussion before any design or code.

**Decision update (2026-12-22, owner):** v1.4 also gets a large UI redesign, specified by the owner in `docs/DESIGN_NEW.md` (last item below).

- **Landing page** (moved here from v1.3). A public page that presents the app before sign-in. Open points: purpose and content (features, screenshots, the character), whether it replaces the current entry page, languages (English and Indonesian), and whether it is part of this repository.
- **Admin dashboard** (section 9, moved here from "no version fixed").
- **Release messages through the admin dashboard.** Today the developer sends mailbox messages with `npm run mail:send` (`V1_2_PLAN.md` section 6, TASK.md v1.2 task 5.2). In v1.4 the owner writes and sends them (for example "What's new in v1.x") from the admin dashboard. This replaces the rule "no admin screen at first" for the mailbox. Open points: who may send (owner only, checked in the database), sending to everyone or to one account, preview and a dry run, English and Indonesian text, a record of what was sent, and keeping the script as a fallback.
- **Large UI redesign (added by the owner on 2026-12-22).** The owner wrote the new design specification in `docs/DESIGN_NEW.md` ("Buku semester": a calm, flat, document-like workspace with thin-bordered panels, a blue-black dark theme and a blue-white light theme, sidebar 248 px / rail 64 px / bottom navigation, the semester switcher above the navigation, the "meeting strip" as the signature element, Settings as a page with rows, and a page-by-page, component, state, motion, copy, and accessibility spec). It replaces the current warm look (`DESIGN.md`) across the whole app, so it touches almost every page and component. Not built; it needs a discussion and a plan (like `V1_3_PLAN.md`) before any code. Points to settle first:
  - `DESIGN_NEW.md` was written without the old `DESIGN.md`, `DATABASE.md`, `TASK.md`, the version plans, the code, the logo, and the character images (its own note at the top). Its **[Asumsi]** items (section 13.2) and open questions (13.3) must be checked against the code and the owner. Examples: it assumes `/register` while the app uses `/signup` (A-01); semester limit 1–14 while the database allows 1–20 (A-05); what happens to the old `DESIGN.md` (Q-01); whether the colors of Nao's images and the logo and PWA icons fit the blue theme (Q-02, Q-03).
  - Its conflict K-02 ("Google sign-in and PWA written as if they exist") is settled by v1.3: both are built and released.
  - Which document wins after the redesign (the order in `AGENTS.md` names `DESIGN.md`), and how references to `DESIGN.md` section 19 in `FEATURES.md` move (the mapping table at the top of `DESIGN_NEW.md`).
  - The owner's note from the v1.3 phone test: the mobile layout sometimes follows the browser mode (desktop site or normal), so the layout is not always consistent on the phone (`TASK.md` v1.3 task 2.6). The redesign's responsive rules (section 4 of `DESIGN_NEW.md`) are the place to settle this.
  - Order of work and size: tokens and theme first, then the shell (sidebar, header, bottom navigation), then the pages one by one, each checked in both themes, both languages, and for accessibility (AA contrast, 44 px targets, status never by color alone, no `opacity` for states). New PWA icons and a new APK only if the logo or the colors change (`twa/README.md`).
  - Its "Potential improvements" (section 13.5: forgot password, quick add, search inside a folder, compact density, turning Nao off) are not part of the redesign until the owner decides.

**Decision update (2026-12-23, owner):** v1.4 is the UI redesign only (plan in `V1_4_PLAN.md`). The landing page, the admin dashboard, and the release messages from the admin dashboard moved to **v1.5**. Email verification with an own SMTP is proposed as the first item of v1.5, before the landing page (open: the owner's go-ahead).

## 8c. Discussion list for the start of v1.4 (written by the agent, 2026-12-22)

The owner asked to note the points to discuss and to discuss them only when the v1.4 session starts. Nothing here is decided. Items marked "check" are the agent's assumptions that must be verified against the code or with the owner first.

**A. Order and size of v1.4**
1. v1.4 now has four items: the UI redesign, the landing page, the admin dashboard, and release messages from the admin dashboard. All in v1.4, or split (for example the redesign alone in v1.4, the rest in v1.5)? The redesign touches almost every file, so mixing it with other work makes review harder.
2. Redesign in one release, or in steps behind the current look (tokens and theme, then the shell, then pages)? Can a half-done redesign be live, or does it stay on a branch until it is complete?

**B. The redesign (`DESIGN_NEW.md`)**
3. What happens to the old `DESIGN.md` (its Q-01): replace it, keep it as a record, or merge the "as built" notes into `DESIGN_NEW.md`. Then update the document order in `AGENTS.md` and the references to `DESIGN.md` section 19 in `FEATURES.md`.
4. Its assumptions (section 13.2) against the code. Known differences so far: the sign-up route is `/signup`, not `/register` (A-01); semesters allow 1–20 and SKS 0–24 in `src/lib/validation/academic.ts`, not 1–14 and 1–8 (A-05). Check the rest: schedule categories (A-02), bottom navigation items (A-04), deadline defaults (A-06), Pomodoro lengths (A-12), the urgency thresholds (A-15, today 3 hours and 1 hour), and the others.
5. Colors of Nao's images (Q-02) and of the logo, favicon, PWA icons, and Android icon (Q-03). A new logo color means new icons (`scripts/make-pwa-icons.mjs`), a new APK (raise `appVersionCode`, `twa/README.md`), and new `theme-color` values in the manifest and the viewport.
6. The owner's note from the v1.3 phone test: the mobile layout sometimes follows the browser mode (desktop site or normal). The layouts switch by viewport width, and "Desktop site" in Chrome gives a desktop-width viewport. Decide whether this is accepted or handled, as part of the responsive rules (section 4 of `DESIGN_NEW.md`).
7. `theme-color` follows the system theme, not the choice in Settings (its K-07, "accepted limit"). Keep it, or let it follow Settings.
8. Text changes from its glossary (section 11.2): which existing English and Indonesian texts change. Every change goes through `en.ts` and `id.ts` and `npm run i18n:check`.
9. Its other open questions: forgot password (Q-04; needs email sending, so it is tied to email verification in section 7), how meetings are made (Q-05), the progress formula (Q-06), editing one occurrence of a series (Q-07), links that are not Google Drive (Q-08, today any http or https link is allowed), edit or delete a semester (Q-09), character limits (Q-10, already in `src/lib/validation/`).
10. How each page is checked: both themes, both languages, 390 px and desktop widths, axe, AA contrast measured again for the blue tokens, 44 px targets, status never by color alone. New README screenshots at the end.

**C. Landing page**
11. Where it lives: today `/` is the dashboard, and the PWA and the Android app start at `/`. A landing page at `/` changes the start page of both (manifest `start_url`, `twa-manifest.json` `startUrl`, and a new APK), unless the landing page shows only to signed-out visitors.
12. Content, languages, and whether it follows the new design.

**D. Admin dashboard and release messages**
13. How the owner is recognised (an admin flag set by hand in the database, checked by RLS), what is shown (counts only, no academic data or notes, section 9), and where it lives (a protected area in this app or a separate app).
14. Sending messages: to everyone or to one account, preview and dry run, English and Indonesian, a record of what was sent, and `npm run mail:send` kept as a fallback.

**E. Left over from v1.3**
15. Email verification with an own SMTP (section 7) is the real fix for the account-linking risk (`V1_3_PLAN.md` section 8). Until then, a stranger who registers someone else's email blocks Google sign-in for the real owner of that address, and only the developer can remove that account.
16. If `unlinkIdentity` fails in `/auth/callback`, the session ends but the Google link stays, and the next Google sign-in would pass as an old link. Decide whether to add a retry or a database-side check.
17. "Create a password" for Google-only accounts (section 10) is still an idea.
18. Small technical items seen in the dev server log: the `/settings` page reports "Could not validate that a segment in your UI has instant navigation" (Next.js Cache Components), and the character images get "Largest Contentful Paint" hints (`loading="eager"`). Neither breaks anything; worth fixing during the redesign.

## 9. Admin dashboard (planned for v1.4, needs a discussion)

A dashboard for the owner to watch the web app and the database. Not designed. First points for the discussion:

- What to watch: number of users and sign-ups, errors, usage of the AI chat (daily counts, not the content), mailbox sending, database size and storage, and the health of the hosted services.
- Where it lives: a separate protected area or a separate small app. Access only for the owner, with a strong check (an admin flag the database sets by hand, not a setting a user can change).
- Privacy: no reading of users'' academic data or notes. Counts and technical numbers only.
- Security: no service-role key in the browser, and every admin query goes through its own protected path. The existing rule "no admin screen at first" for the mailbox (`V1_2_PLAN.md` section 6) would be revisited here.

## 10. Ideas left out of v1.2

Small ideas that came up while planning v1.2 and were not scheduled:

- The character mentions new mail, and a "what's new" message opens by itself once after a release.
- The AI can write data (for example "add a deadline"), with a confirmation step.
- A course status (in progress, passed) so statistics can show SKS cleared and remaining.
- Function calling for the AI chat if the data grows beyond a compact snapshot.
- A password for Google-only accounts: an optional "Create a password" in Settings, so such an account can also sign in with email and password (for example in the APK or on another device). The owner judged a Google outage rare, so it is not part of v1.3 (decision 2026-12-20).

## 11. Other future plans

To be added by the owner over time, in later updates. No version is fixed for the items below. The first group came out of the v1.4 redesign: the redesign changes the look only, so anything it suggests that adds behavior is held here.

From `DESIGN_NEW.md` (held back, not built):
- A default title for links added from the attendance box in the schedule popup (for example "Material of meeting 7").
- Forgot password (needs own email sending, see section 7).
- A quick-add shortcut.
- Search for links inside a course folder.
- A compact density for tables.
- An option to turn Nao's card off completely.
- Editing or deleting one occurrence of a recurring event.
- Settings: theme and language as select boxes; a toast "Saved" after a change; a solid red Delete account button (today both danger triggers are outlined, the confirm button is solid).
- Statistics on phones: table rows as cards with stacked bars; the weekly chart showing the last 8 weeks with "See all".
- File Manager: an "Add link" button on the folder overview with a course choice; the kind as a segmented choice in the link form.
- Deadlines: groups that can be collapsed (Completed closed by default), an "Undo" toast after marking done, a compact suggestion panel on narrow screens ("See 2 more"), priority as a segmented choice in the form.
- Schedule: a full-height page where only the event list scrolls; an hour grid (06.00 to 22.00) in the week view; the course filter as a removable chip "Course: ..." instead of a select.
- An Edit button on the course detail page (today courses are edited from the course list).
- A side drawer for the course summary (today it opens as the dialog it already was).
- A checkbox on the dashboard deadline list to mark a deadline done, with an "Undo" toast.
- A "Show password" button in the password fields of log in and sign up.
- A "Try again" button on the Google sign-in error page that restarts the Google flow (today: "Back to log in").
- Errors shown on the email or password field itself instead of above the form.
- "Discard changes?" prompt when a dialog with a changed form is closed by the backdrop, Escape, or the close button (today the backdrop closes it at once).

---

## 12. Order and release notes

- v1.0: everything in `V1_PLAN.md`, released.
- v1.1: `V1_1_PLAN.md`, released (Pomodoro, delete account, greeting card, character, notes wall).
- v1.2: `V1_2_PLAN.md`, released as `v1.2.0` on 2026-12-12: character update (1:1 images, angry), reset account, schedule-attendance-files connection, semester statistics, mailbox (as an icon with a popup), AI chat with Nao (Gemini), the Ubuntu and JetBrains Mono fonts, sign-out after 7 days away, new README.
- v1.3: sign-in with Google and the Android app (section 8). Each needs a discussion first.
- v1.4: admin dashboard (section 9), landing page, and release messages sent to the mailbox from the admin dashboard (section 8b). Each needs a discussion first.
- v1.4: released as `v1.4.0` on 2026-12-25: the UI redesign (`V1_4_PLAN.md`), new logo, Android app 1.4.0. Landing page, admin dashboard, and release messages from the admin dashboard moved to v1.5 (email verification with an own SMTP proposed first).
- v1.4, added 2026-12-22: large UI redesign following `docs/DESIGN_NEW.md` (section 8b). Needs a discussion and a plan first.
- Future v1.x, no version fixed: Google Drive API (section 5), email verification with the own confirmation email (section 7).