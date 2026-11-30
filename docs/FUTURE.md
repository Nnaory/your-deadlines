# Future Plans (v1.1 and later)

Ideas the owner wants after v1.0 is released. They are recorded here so that nothing is lost. None of them is built. Each needs a design discussion and the owner's approval before any code (`ROADMAP.md` section 13, `ARCHITECTURE.md` section 14). The plan for v1.0 itself is in `V1_PLAN.md`.

The owner will add more future plans over time, in later updates. Add them to section 4 as they arrive.

---

## 1. Interactive time-notes wall (planned for v1.1)

Owner's idea, kept in full:

- Make an **interactive page for time notes**. Notes can be **pinned like on a wall** in the profile. It should feel like **paper that is stuck on a wall**.
- The **wall can be made wider**.
- The paper notes can be **"ditumpul" or cleared** ("dibersihkan"). The word "ditumpul" is probably a typing slip for "ditumpuk" (stacked or piled up); to be confirmed with the owner. Cleared means taken off the wall.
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

Open points: the meaning of "ditumpul", the maximum wall size, paper styles (colors, tape, pins), whether notes can be resized, what "bersihkan" removes (from the wall only, or deleted for good).

## 2. Pomodoro timer (planned for v1.1)

Owner's idea: a **Pomodoro timer for studying**. It is a **helper feature, not a main feature**, added "so there are a few more features".

Plan sketch (to be discussed):

- A small timer (for example 25 minutes of focus, 5 minutes of break, a longer break after four rounds), with start, pause, and reset, and a choice of lengths in Settings.
- Runs in the browser only; no database needed at first. Keeps correct time even if the tab is in the background (compute from timestamps, not from a counter) and survives a page refresh (state in `localStorage`).
- Where: a small widget (dashboard or a floating button) and/or a page of its own. Optionally pick a course or a deadline to study for (a label only; it must not create links between Schedule, Deadlines, and Files, see `FEATURES.md` section 12).
- A sound or a notification when a round ends; the notification permission is optional and asked only when the user turns it on.
- Optional later: a count of finished rounds per day, shown in the profile.
- Both languages (F2 of `V1_PLAN.md`). Accessible: the remaining time is announced at the end of a round, not every second.

## 3. AI question and answer (needs a discussion)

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

## 4. Other future plans

To be added by the owner over time, in later updates. (Empty on purpose.)

---

## 5. Order and release notes

- v1.0: everything in `V1_PLAN.md`, then deploy.
- v1.1: the interactive notes wall and the Pomodoro timer are the first planned items. The AI question and answer comes after the discussion in section 3.
