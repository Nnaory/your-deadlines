# V1_4_PLAN.md: v1.4, the UI redesign

Plan for v1.4. Written 2026-12-23 after the owner's answers in the v1.4 discussion. v1.4 holds **one item: the large UI redesign** specified in `docs/DESIGN_NEW.md`. The landing page, the admin dashboard, and release messages from the admin dashboard moved to **v1.5** (`FUTURE.md` section 8c).

## 1. Scope and rules

- **Look and interaction only.** The redesign follows `DESIGN_NEW.md` for design. Logic, data, features, routes, limits, and architecture stay as built. Where `DESIGN_NEW.md` touches something technical, the code and `ARCHITECTURE.md` win, and `DESIGN_NEW.md` is corrected (done in task 0.2).
- **No new features.** If the design adds a feature, it is not built. It is recorded in `FUTURE.md` section 11 (no version) and that part of the design is held back.
- **Branch.** The work happens on a branch `redesign`. A half-done redesign is never live. It merges into `main` when all pages are done (task 4.3).
- **Old design rules.** `DESIGN.md` stays the rule for any change on `main` until the merge. At task 4.2 it moves to `docs/archive/DESIGN_v1.md` (with its "as built" notes that still apply merged into the new file) and `DESIGN_NEW.md` becomes `DESIGN.md`. `AGENTS.md` and the `FEATURES.md` references to `DESIGN.md` section 19 are updated then.
- **Checks per page** (both themes, both languages, 390 px and desktop): `npm run typecheck`, `npm run lint`, `npm run i18n:check`, axe, AA contrast of the tokens used, touch targets of 44 px, status never by color alone, no `opacity` for states, keyboard use and visible focus. `db:check` is not needed (no schema change).
- One task at a time, then the owner's review (`AGENTS.md`).

## 2. Decisions (owner, 2026-12-23)

| # | Decision |
|---|---|
| 1 | v1.4 is the redesign only. Landing page, admin dashboard, and release messages moved to v1.5 |
| 2 | Redesign on a branch, merged when complete |
| 3 | `DESIGN.md` archived and replaced at the end (see section 1) |
| 4 | Semester 1-20 and SKS 0-24 (code), not 1-14 and 1-8 |
| 5 | Sign-up route stays `/signup` |
| 6 | The redesign takes the design only. Technical content of `DESIGN_NEW.md` is adjusted to the current architecture |
| 7 | New logo: the owner adds `src/icons/logo-icon.svg` (one file for both themes). The old `logo-icon-light.svg` and `logo-icon-dark.svg` are deleted. The agent derives the component, favicon, PWA icons, and the Android icon. A new APK is built |
| 8 | Theme (D-12): the dark theme is near-black **neutral** with blue as the accent. The light theme is white with neutral grays and the same blue accent. The blue-tinted hex values in `DESIGN_NEW.md` section 3.1 are replaced by neutral ones in task 1.1, with AA contrast measured again. Nao's images fit both themes |
| 9 | `theme-color` keeps following the system theme (not the choice in Settings) |
| 10 | No color per course |
| 11 | Theme choice keeps Sistem (default), Terang, Gelap |
| 12-19 | As proposed: the phone "desktop site" layout is accepted for browsers; edit of a recurring event stays whole-series; any http/https link is accepted; the existing `/semesters` page keeps rename and delete; progress uses `courseProgress`; forgot password is not part of v1.4; "potential improvements" (13.5) are not part of v1.4; the changed texts are listed once and approved |
| 20-23 | As proposed: check method (section 1), work order (section 4), email verification first in v1.5, the two dev-log warnings are fixed during the redesign |
| A-04 | Bottom navigation stays four items: Home, Schedule, Deadlines, More |
| A-09 | Nao's card starts minimized on narrow screens and can be opened again as before; the user's choice in `localStorage` wins |
| A-16 | The attendance box in the schedule popup keeps adding links as today, with no default title. The idea of a default title goes to `FUTURE.md` |
| shell | Semester switcher on top of the navigation with a "Manage semesters" link to `/semesters`; Profile through the profile chip; Settings above the chip; Log out in the chip menu |
| font | Newsreader is already installed (used for the quote card). No new font. It may also be used for large headings if the design needs it |

## 3. What changes in the code (overview)

Almost every page and shared component. What does not change: `src/lib/data/`, `src/lib/validation/`, server actions, migrations, the AI route, the mailbox data, Pomodoro and statistics logic.

Known layout differences from the current build (found in the task 0.1 audit):
- Sidebar is 240 px and shows at `lg` and above; below that is the bottom navigation. The new design adds a 64 px rail for tablets and a 248 px sidebar.
- The sidebar has 9 items today (7 main, Semesters, Profile). The new one moves Semesters into the switcher and Profile into the chip.
- The folder page `/files/[courseId]` groups by category; the new one shows category tabs (a filter, no new data).
- The deadline form has an optional time ("No time" means the end of the day).

## 4. Task order

Status: `[ ]` todo, `[~]` in progress, `[x]` done, `[?]` needs the owner.

### Phase 0: preparation and documents
- [x] 0.1 Audit the **[Asumsi]** items of `DESIGN_NEW.md` against the code; owner decided the differences (2026-12-23)
- [x] 0.2 Adjust `DESIGN_NEW.md` to the current architecture: header note, routes, limits, bottom navigation, Nao card, presence links, deadline time, semester switcher, theme decision D-12, logo, assumption table with "Status v1.4"
- [x] 0.3 Write this plan, update `TASK.md` and `FUTURE.md`, add this plan to `AGENTS.md`
- [x] 0.4 Branch `redesign` created from `main`; the v1.4 documents are committed on it (2026-12-23)
- [x] 0.5 Texts listed and approved by the owner (section 6): only "Sign up / Daftar" and "Sudah lewat / Akan datang" change wording, applied in tasks 3.1 and 3.4 that change (`DESIGN_NEW.md` section 11.2 against `en.ts` and `id.ts`) and get the owner's approval once. Also check A-08, A-10, A-13, A-14, A-17 against the code

### Phase 1: foundation
- [x] 1.1 Color tokens for both themes (neutral dark, white light, blue accent), AA contrast measured and written down; `globals.css`; theme default and no flash on load
- [x] 1.2 Typography, spacing, shape (thin-border panels, no shadows except pop and modal), motion
- [x] 1.3 New logo (done 2026-12-23; the owner's file is a raster picture, so it was cropped and converted, see TASK.md): needs `src/icons/logo-icon.svg` from the owner. Update `logo.tsx`, `src/app/icon.svg`, `scripts/make-pwa-icons.mjs` (colors) and the PNG icons, `theme-color`; delete the two old logo files
- [x] 1.4 Shared components that already exist restyled in place (button with six variants, field, select, dialog and confirm dialog, empty state with optional icon, skeleton, status message, page header). New primitives (segmented, tabs, badge, table, toggle, checkbox, popover, toast, panel) are written by the first page task that needs them, so none is built unused (`AGENTS.md`: no abstractions the task does not need)

### Phase 2: shell
- [x] 2.1 Sidebar 248 px, rail 64 px (tablet), bottom navigation (four items) and "More" sheet
- [x] 2.2 Semester switcher, page header, clock, profile chip menu, Settings entry

### Phase 3: pages (one task each; each checked as in section 1)
- [x] 3.1 Login, sign-up, auth error, new semester (including the no-semester state)
- [x] 3.2 Dashboard (greeting card with Nao, Pomodoro card, lists)
- [x] 3.3 Courses and course detail
- [x] 3.4 Schedule (calendar, list, detail popup with the attendance box, `.ics` import) and the meeting strip; Attendance page
- [x] 3.5 Deadlines and the work-order suggestion panel
- [x] 3.6 Files (folders) and the course folder with category tabs
- [x] 3.7 Statistics
- [ ] 3.8 Profile, notes wall, Pomodoro section
- [ ] 3.9 Settings as a page of rows, including the danger zone (reset and delete account) and the `/semesters` page
- [ ] 3.10 Mailbox popup, AI chat, offline page, 404 and error pages

### Phase 4: finish and release
- [ ] 4.1 Final audit of all pages (contrast, focus, targets, states without `opacity`); fix the two dev-log warnings (`/settings` instant navigation, `loading="eager"` on character images)
- [ ] 4.2 Update `FEATURES.md`, `ARCHITECTURE.md`, `README` and its screenshots; archive the old `DESIGN.md` and rename `DESIGN_NEW.md` to `DESIGN.md`; update `AGENTS.md`
- [ ] 4.3 Merge `redesign` into `main`; build the new APK (raise `appVersionCode`, `twa/README.md`), check it on the phone
- [ ] 4.4 Tag `v1.4.0`, GitHub Release with the APK, send "What's new in v1.4" with `npm run mail:send`

## 5. Open points
- The neutral dark and light hex values (task 1.1) wait for the owner's review.
- The logo file (task 1.3): the owner is drawing it. Needs a clean square SVG (viewBox, text as paths) that reads on white and on near-black.
- The list of changed texts (task 0.5).

## 6. Text changes (task 0.5, proposal; waits for the owner's approval)

Checked: `DESIGN_NEW.md` section 11.2 against `src/lib/i18n/messages/en.ts` and `id.ts`. Everything else in the glossary already matches (Schedule/Jadwal, Attendance/Kehadiran, Courses/Mata kuliah, Statistics/Statistik, Settings, Profile, priorities, Cancel/Close/Delete, Log in/Masuk, Log out/Keluar). The app already speaks to the user as "kamu" in Indonesian (no "Anda").

Differences. Recommendation for each is in the last column; the app's current words were chosen earlier by the owner in some cases, so they stay unless approved to change.

| Place | Now (EN / ID) | `DESIGN_NEW.md` (EN / ID) | Recommendation |
|---|---|---|---|
| Sidebar: dashboard | Dashboard / **Dasbor** | Dashboard / Dashboard | Keep "Dasbor" |
| Sidebar: deadlines | Deadlines / **Tenggat** | Deadlines / Deadline | Keep "Tenggat" (also used in the old design document) |
| Sidebar: files | **File Manager** / **Berkas** | Files / File | Keep both (the feature is called File Manager in `FEATURES.md`) |
| Mailbox | Mailbox / **Kotak surat** | Mailbox / Kotak pesan | Keep "Kotak surat" (the v1.2 plan) |
| Sign-up button and page | **Create account** / **Buat akun** | Sign up / Daftar | Change to "Sign up" / "Daftar" to match the glossary and the route `/signup` |
| Schedule tabs | Past, Upcoming / **Lewat**, Mendatang | Past, Upcoming / **Sudah lewat**, Akan datang | Change the Indonesian to "Sudah lewat" and "Akan datang" |
| Deadline URL error | Enter a web link that starts with http:// or https:// | "...full link that starts with https://" | Keep (http is allowed) |
| Deadline levels | Urgent (two levels) | Due soon / Urgent / Overdue | Keep two levels; labels as in the code |

Everything else: texts inside each page keep their current keys. Where a page task finds text that must change for the design (for example a new heading), it is listed in that task, added to `en.ts` and `id.ts` together, and checked with `npm run i18n:check`. Only the rows above change wording of existing texts.
