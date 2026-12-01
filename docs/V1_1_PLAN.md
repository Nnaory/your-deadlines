# V1.1 Plan

The plan for everything between the v1.0.0 release and v1.1. Written from the owner's requests. Status marks follow `TASK.md`. Ideas for v1.2 and later are in `FUTURE.md`. Image rules for the character are in `CHARACTER_ASSETS.md`.

Decisions marked **(agent)** were left to the agent by the owner ("decide the best"). They can be changed by the owner at any time.

## 1. Order of work

Simple first. One task at a time, then owner review (`ROADMAP.md` section 13).

1. **Pomodoro timer** (browser only, no database).
2. **Delete account** (one database function, Storage cleanup, Settings screen).
3. **Greeting footer card** (layout, layer, panic look, chat placeholder; no images yet).
4. **Anime character** (emotions, motion, effects, interaction).
5. **Time-notes wall** (new columns, drag and drop, storage manager). The most complex item, so it goes last.
6. **Own confirmation email** (final feature, added by the owner before the release).

Each item ends with `typecheck`, `lint`, `i18n:check`, and where the database changes, `db:push`, `db:types`, and `db:check`. Every new text exists in English and Indonesian.

---

## 2. Pomodoro timer

A helper feature, not a main feature. **No sidebar or bottom-nav entry and no page of its own.**

### Where it lives

- **Dashboard:** a card **below** the main content (after the course tiles and link lists). It is a helper, so it must not push the main features down.
- **Profile:** a new section **"Other features"** **below the bio** (the "About you" card). The same timer is shown there.
- Both places show the **same timer**: one state in `localStorage`, so starting it on the dashboard shows it running on the profile, and the other way round. A `storage` event keeps open tabs in step.

### Behavior

- Phases: focus (25 min), short break (5 min), long break (15 min after four focus rounds). Start, pause, reset, and skip to the next phase.
- Lengths and the number of rounds before the long break are set on the card itself (small "Settings" disclosure), saved in `localStorage` **(agent)**. No database. Limits: focus 1 to 120 min, breaks 1 to 60 min, rounds 2 to 8.
- Time is computed from an end timestamp (`endsAt`), not from a counter, so it stays right in a background tab and after a refresh. The display updates once a second while visible.
- The next phase does **not** start by itself. When a phase ends, the card shows that it is over and waits for the user **(agent)**.
- End of a phase: a short sound (off by default, a switch on the card) and the tab title shows the remaining time while running. Browser notifications are **not** in v1.1 **(agent)**, to avoid a permission prompt for a helper feature.
- Optional label (free text, up to 60 characters, "what are you studying?"). It is only text. It must not link to a course or deadline (`FEATURES.md` section 12).
- Finished focus rounds today: a small counter kept in `localStorage` (not in the database) **(agent)**.

### Accessibility

- The remaining time is a `timer` role that is **not** a live region (no announcement every second). A separate polite live region says "Focus round finished" or "Break finished" once, at the end of a phase.
- Buttons are real buttons, 44 px targets, visible focus. The phase is shown by text and icon, not by color alone. With `prefers-reduced-motion` the progress ring does not animate, it only updates.

### Build notes

- Pure logic (phase order, remaining time, transitions) in `src/lib/pomodoro/` with script checks, one client component shared by the dashboard and the profile, one small `useSyncExternalStore`-style hook over `localStorage`.
- The server never reads the clock. The card renders a neutral state on the server and fills in on the client.

---

## 3. Delete account

Deletes **everything** of the user and keeps **nothing**. Lives at the bottom of Settings, in a "Danger zone" card.

### What is deleted

All rows through the existing `on delete cascade` from `auth.users`: semesters, courses, meetings, attendance, schedules, deadlines, files, `user_settings`, `profiles`, `notes` (including wall positions). Also the **profile photo in the `avatars` bucket**, and the account itself in Supabase Auth. No soft delete, no archive, no export copy.

### Flow

1. The user opens Settings, Danger zone, "Delete account". A dialog explains in plain words what is deleted and that it cannot be undone.
2. The user types their **email** and their **password** (re-authentication, so a stolen open session cannot delete the account).
3. The server action (in this order):
   1. Verifies the password with the user's own session.
   2. Lists and removes **every object in the user's own folder** of the `avatars` bucket (the user's own session, allowed by the storage policy). If this fails, **stop**; the account is not deleted, because the photo must not be left behind.
   3. Calls the database function `delete_my_account()`, which deletes the user's row in `auth.users` (cascade removes all data).
   4. Signs out, clears the language cookie and the app's `localStorage` keys (Pomodoro, character, card state), and goes to the login page with a short "Account deleted" message.
4. A check confirms that no row and no storage object of that user remains.

### How the account is deleted **(agent)**

Two options were compared:

| Option | For | Against |
|---|---|---|
| A. Auth Admin API with the service-role key | Standard, simple call | A key that can do anything must be stored on Vercel and in `.env.local`. A leak is a full compromise. |
| **B. `security definer` function `delete_my_account()`** | No new secret. Can only delete the caller's own row (`auth.uid()`). Smallest blast radius. | One migration, and the function must be checked by `db:check`. |

**Chosen: B.** `execute` is granted to `authenticated` only (revoked from `public` and `anon`), `search_path` is fixed, and the function takes no arguments. If Supabase refuses a delete on `auth.users` from this function, the fallback is A, and the owner is asked before any key is added.

### Limits that the app cannot change

Supabase may keep short-lived infrastructure backups and logs of the hosted project for its own operations. The app does not store any copy. This is stated in the confirmation dialog in simple words.

### Checks

- `db:check`: after `delete_my_account()` as user A, A has no rows in any table, user B is untouched, anon and other users cannot call it on someone else (there is no argument to abuse).
- Script or browser run with a temporary account that has a photo and notes: after deletion the bucket folder is empty, sign-in fails, and no row remains. Wrong password and wrong email do nothing.
- The account stays deleted even if the browser is closed halfway: because the photo goes first and the account last, the worst partial state is "photo gone, account still there", which can be retried.

---

## 4. Greeting footer card and anime character

Replaces the v1.0 expression card (text faces, `FEATURES.md` 17.3). The urgent rule `findUrgent` and the greeting sentences are reused.

### 4.1 The card (task 3)

- **Footer on every workspace page.** It is a fixed layer **above** the page (higher z-index than the content, below dialogs and the loader). It stays while the user scrolls and while they move between pages.
- **Position:** at the bottom, **toward the right**. Small: about 320 px wide on desktop, a compact version on mobile. On mobile it sits **above the bottom navigation** and never covers it.
- **Never blocks the work:** the page gets bottom padding equal to the card height so the last row can always be reached. The card has a **minimize** button (the card folds to a small tab with the character's face). The choice is remembered in `localStorage`. In the panic state the card can be minimized too, but a small danger badge stays visible so the warning is not lost.
- **Content:** greeting line with the first name and time of day, one friendly sentence (same set as v1.0, plus a few lines per emotion), and the **chat placeholder**.
- **Chat placeholder:** a field and a send button, both disabled, with the label "Chat is coming soon". It is `aria-disabled` and not focusable, and not a link. Later it becomes the place for the AI (`FUTURE.md`). Nothing is sent anywhere.
- **Panic state (kept from v1.0):** when an open deadline is less than 3 hours away or passed less than 3 hours ago, the card turns striking (danger color and a pulsing ring), names the task and the time left, asks the user to finish it, and links to Deadlines. The character shows the worried emotion. Not color alone: an icon and text say it too.
- The old dashboard expression card is **removed**. The dashboard greeting header stays.
- `prefers-reduced-motion`: pulses, bobbing, and effects stop. The face still changes.
- Screen readers: the card is a labelled `complementary` region. Speech bubbles are **not** a live region (no constant chatter). Only the panic state is announced once when it starts.

### 4.2 The character (task 4)

- **Images:** anime character, half body, transparent WebP, nine emotions, in `public/characters/<id>/` (rules in `CHARACTER_ASSETS.md`). The owner draws them. Until they exist, a placeholder silhouette is shown and everything else works.
- **Placement:** the character starts at the **bottom edge of the card** and is **larger than the card**. The body is cut at the card's bottom line, and the head, neck, and shoulders rise **above the top edge**. About 200 to 240 px wide on desktop. The card text sits to the left of or below the face so it never hides it. The image is `alt=""` (decorative); the emotion is also written in the bubble text.
- **Nine emotions:** `idle`, `blink`, `talking`, `happy`, `thinking`, `worried`, `sleepy`, `waving`, `blushing`.

| Emotion | When |
|---|---|
| idle | Default |
| blink | A split second every 3 to 6 seconds, over idle |
| talking | While a neutral line types out. One picture the whole time (no alternating with idle), the body nods a little. If a `talking-2` picture exists later, the two can alternate |
| happy | Click, a deadline just marked done, good news |
| thinking | Random when idle, and the character "thinks" before replying to a click |
| worried | Panic state (deadline close) |
| sleepy | Between 00:00 and 05:00 local time, or after 2 minutes without any input |
| waving | First open of the day, and a random greeting |
| blushing | Clicked many times in a row (5 clicks within 8 seconds), or a compliment line |

- **Click:** the character changes to a new emotion (never the same one twice), says a **different line** (a bank of lines per emotion in both languages), and plays its effect. Lines never repeat twice in a row.
- **Random moments:** when nothing happens for 12 to 30 seconds the character picks thinking, waving, or a small stretch. Random moments pause when the tab is hidden and stop with reduced motion.
- **Rules by priority:** panic (worried) > click reaction > sleepy (time or inactivity) > first open waving > random idle moments.
- **Motion (CSS only, on `transform` and `opacity` of the animation, no layout changes):** slow breathing (scale of about 1%), a gentle sway, a small hop when happy, a shake when worried, a nod when talking, a lean when thinking, a hand-wave rocking when waving, a droop when sleepy. Changing emotion is a short cross-fade between the stacked, preloaded images, with a tiny pop so there is no jump (the head and shoulders are at the same place in all images).
- **Effects:** sparkles when happy, floating hearts when blushing, a sweat drop and a trembling outline when worried, "Zzz" when sleepy, small question marks or dots when thinking, music or speech marks when talking. They are small absolutely positioned elements with CSS animation, removed when done, at most about 6 at once.
- **Speech bubble:** typed out letter by letter, skipped to the full text with reduced motion, hidden again after a few seconds (not on panic). The bubble is a visual layer; the card text carries the same message for screen readers.
- **Performance:** only the current and the next image are decoded visibly, the others are preloaded after first paint (`next/image` with explicit size, `priority` only for `idle`). One timer drives all random events and is cleared on unmount. No animation library. Nothing animates `width`, `height`, `top`, or `left`.
- **More characters later:** the folder name is the character id. A choice in Settings is **not** built in v1.1 **(agent)**. One character `default`.

### 4.3 Open point

The owner will draw the images. The agent builds with the placeholder first. The nine file names are fixed in `CHARACTER_ASSETS.md`.

---

## 5. Time-notes wall

A pinboard for the time notes. It **moves into the profile as a small card that expands**; it is not a separate page.

### 5.1 The small card and the expansion

- A **small "Time-notes wall" card** in the empty area to the right on the profile page (below the photo and on larger screens beside the other cards; on mobile it stacks). It shows a tiny preview (a few note shapes on the grid motif) and the number of notes on the board and in storage.
- The user **opens it to expand**. The board grows from that same card to cover the screen (a short grow animation from the card's position; without animation under reduced motion). It is a modal layer with a focus trap, a visible close button, and Escape to close. "Moves, but expands from one place."
- ~~The existing "Time notes" list on the profile stays.~~ Changed by the owner after review: the list is removed. All notes are reached through the wall only (notes on the board are opened with a click; stored notes are in the folder manager).
- Owner's layout after review: the wall opens as a **popup** over the page (the page behind is darkened). The board fills the left side (only the grid). A narrow column on the right holds the title, a small "How it works" link (the explanation opens only when it is clicked), "New note", and at the bottom the folder with the close button next to it.

### 5.2 The board

- A **checked (grid) pattern** background, theme tokens, low contrast, no text on the lines.
- **Fixed board size** (for example 2400 x 1600 board units) that the user pans and scrolls inside the expanded view **(agent)**. A wider setting per user is not needed, so no `user_settings` column.
- **All notes have the same size.** No resizing, to keep it simple. The text shows in full when the note is opened; on the board a note shows the date and the first lines.
- **The user can create notes on the board** (a "New note" button; the note appears in a free spot at the top of the pile) and **drag them around**. A note created here is the same time note as in the list (a date, default today, and text).
- **Stacking:** notes can lie **on top of each other**. A note that is picked up or just dropped goes to the top (highest `z`). The order is kept.
- **Folder at the bottom right** of the board: **the storage and manager.** Dropping a note on the folder stores it: it **still exists**, it is just **not drawn** on the board.
- **Manager** (opens when the folder is clicked): a list of stored notes (date, first lines). Select one, then **"Add to board"** and it returns to the board (at a free spot, on top). Stored notes can also be edited and deleted there (delete asks for confirmation).
- **Keyboard and screen readers (dragging alternative, WCAG 2.5.7):** a note can be focused with Tab, moved with the arrow keys (Shift for bigger steps), brought to the front with a key, and sent to the folder with a button ("Move to storage") or a key. Every board note also has a "Move to storage" button on its menu. The notes have a real reading order (by `z`, then date) and a visible focus.
- **Touch:** pointer events with `touch-action` so a note can be dragged and the board still scrolls with two fingers or by dragging the empty board.

### 5.3 Data **(agent)**

New columns on `notes` (a migration; needs the owner's approval when it is applied):

| Column | Type | Rule |
|---|---|---|
| `on_board` | boolean, default `false` | `true` = drawn on the board, `false` = in storage (the manager). All old notes start in storage. |
| `board_x` | integer, null when stored | 0 to the board width minus the note width |
| `board_y` | integer, null when stored | 0 to the board height minus the note height |
| `board_z` | integer, default 0 | Stacking order; new top = max + 1 |

- CHECK: `on_board` implies `board_x` and `board_y` are not null. At most **60 notes on the board** per user (enforced in the server action and by a trigger or CHECK-by-function) so the board stays light **(agent)**. Notes in storage are not limited except by the existing note rules.
- Paper color and a slight tilt are **not stored**: they come from a hash of the note id, so the same note always looks the same and no extra columns are needed **(agent)**.
- When `board_z` grows large the server renumbers the pile (1..n) on save. No new table.
- RLS is unchanged (own rows only). `db:check` gets checks for the new rules.
- The dashboard card shows the **newest note overall** (latest date, then latest written), whether on the board or in storage **(agent)**.

### 5.4 Performance (must not be heavy)

- During a drag the note is moved with `transform: translate3d` directly on the element (a ref and `requestAnimationFrame`), **not through React state**. Other notes do not re-render. Position is saved **once, on drop** (a server action), with an optimistic update.
- Notes are small memoized components. The board uses `contain: layout paint` and `will-change: transform` only on the note being dragged. Notes that are fully outside the visible part of the board are skipped (`content-visibility: auto` on a wrapper, or a simple viewport check).
- Shadows are cheap (one small box-shadow, no blur filters, no `backdrop-filter`). No images on the notes.
- The 60-note cap, plus rendering only `on_board` notes, bounds the work. Stored notes are plain list items.
- Only the id, date, first lines, and position are sent for the board; the full text loads when a note is opened.
- Checked in a real browser with 60 stacked notes: frame times while dragging, and no layout work in the performance trace.

### 5.5 Checks

- Pure functions (clamping to the board, free spot, renumbering the pile) with script checks.
- `db:check`: new columns, the `on_board` CHECK, the cap, isolation of positions between users.
- Browser run: create on the board, drag, stack, drop on the folder, open the manager, add back, delete, keyboard move, touch (emulated), axe on the board and manager, light and dark, both languages, mobile and desktop.

---

## 6. Final feature: email verification with an own confirmation email (cancelled for v1.1, moved to a later version)

**Owner's decision:** the own email is cancelled for v1.1 because it needs custom SMTP. Email verification is **turned off** (enable_confirmations = false, pushed with `supabase config push`). A new account is signed in right away and goes to "create your first semester". The prepared work stays in the repository for later: the template, the `/auth/confirm` route, the language in the user metadata, and the commented `smtp` and `template` blocks in `supabase/config.jsonc`. See `FUTURE.md` section 7.

The plan as it was written:

Owner's request before the release: sign-up must be confirmed by email, and the confirmation email should look like the app.

- **Verification:** already required since Phase 1 (`enable_confirmations` is on). A new account cannot sign in before the link is opened.
- **Own email:** `supabase/templates/confirmation.html`. Light theme colors, the logo, a serif title, one accent button, the plain link below it, and a short footer. Table layout with inline styles, because email apps support little CSS (no web fonts, no SVG). English or Indonesian, following the language chosen on the sign-up page (sent as `language` in the user metadata; old accounts without it get English).
- **Link:** `/auth/confirm?token_hash=…&type=email` (new route). It verifies the one-time token and works even when the email is opened on another device or browser. The old `/auth/callback` stays for the default email.
- **Blocker (needs the owner):** Supabase does not deliver to addresses outside the project team without custom SMTP, and since June 2026 new free-tier projects cannot edit email templates until custom SMTP is set up ([Supabase changelog](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier), [custom SMTP guide](https://supabase.com/docs/guides/auth/auth-smtp)). So the template is written and prepared in `supabase/config.jsonc` (commented out) but not pushed. Steps when the owner has chosen an SMTP provider: create the account and sender, put `SMTP_USER`, `SMTP_PASS`, `SMTP_SENDER` in `.env.local` (never in the repository), uncomment the `smtp` and `template` blocks, raise the email rate limit, run `npx supabase config push`, then test one real sign-up.
- **SMTP options (agent's notes, owner decides):** Brevo (free 300 emails a day, a single verified sender address is enough, no own domain needed), Gmail SMTP with an app password (simple, about 500 a day, sends from a personal address), Resend (free 3000 a month, but needs an own domain; a `vercel.app` address cannot be verified).

## 7. Definition of done for v1.1

- All five items built, each reviewed by the owner.
- `npm run typecheck`, `lint`, `i18n:check`, `build`, and `db:check` pass.
- Accessibility pass on the new screens (keyboard, focus, AA contrast, 44 px targets, no state by color alone, reduced motion), English and Indonesian, light and dark, desktop and mobile.
- Docs updated; `TASK.md` shows the final state; a test account used for checks is removed afterwards.
- Release as `v1.1.0` by a push to `main` only after the owner's go-ahead.

## 8. Open decisions

None block the start. Everything marked **(agent)** above is a proposal the owner may change. Needs the owner later: the character images (nine files), and approval of the `notes` and function migrations when they are applied.
