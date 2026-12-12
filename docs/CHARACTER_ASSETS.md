# Character assets (v1.1, updated for v1.2)

Put the anime character images in `public/characters/<character-id>/`. The first character is `default`. More characters can be added later as new folders (for example `public/characters/mika/`). The folder name is the character id: lowercase letters, digits, and hyphens only.

## Files per character

Ten required files (v1.2: `angry.webp` is new), named exactly like this:

| File | Emotion | Used when |
|---|---|---|
| `idle.webp` | Idle | Default pose, eyes open, mouth closed |
| `blink.webp` | Blink | Same pose as idle, eyes closed (shown for a split second now and then) |
| `talking.webp` | Talking | Same pose as idle, mouth open. Shown as the single picture for the whole time a neutral line is typed (the body nods a little). It does not alternate with idle |
| `happy.webp` | Happy | A deadline was finished, good news, a click |
| `thinking.webp` | Thinking | Random moment, or while waiting |
| `worried.webp` | Worried | A deadline is less than 3 hours away (panic, level 1) |
| `angry.webp` | Angry | A deadline is less than 1 hour away (panic, level 2). A deadline that already passed (up to 3 hours ago) also uses it (owner's decision, `V1_2_PLAN.md` section 2.2) |
| `sleepy.webp` | Sleepy | Late night or early morning, or long inactivity |
| `waving.webp` | Waving | First visit of the day, greeting |
| `blushing.webp` | Blushing | Clicked many times, or a compliment line |

Optional later: `talking-2.webp` (a second mouth shape). If it exists, the mouth can alternate between the two talking pictures. Until then, one picture is used.

## Image rules

- Format: **WebP with a transparent background** (PNG is accepted too; name it `.png` and tell the agent). No background, no frame, no shadow baked in.
- Size (v1.2): the same canvas for all ten files, **square (1:1), 1000 x 1000 px**. Shown at about 200 to 240 px wide, so 1000 px keeps it sharp on high-density screens. (v1.1 suggested 800 x 1000 px, 4:5; the owner replaced the images.)
- Framing: **half body**. The bottom edge of the image is the cut line (the chest or waist) and sits on the bottom edge of the greeting card. The head can reach the top of the canvas. The head and shoulders must be at the **same position and scale in all ten images**, only the face and arms change. Then the images can cross-fade without jumping.
- Weight: keep each file **under 150 KB** (about 1.5 MB per character for all ten; the current files are 45 to 70 KB). Use WebP quality 80 to 85.
- Do not write text inside the images (the app is bilingual; speech is shown in a bubble made by the app).
- Light and dark themes use the same image, so check that the edges look clean on both a white and a near-black background.

Until the images exist, the app shows a simple placeholder silhouette, so nothing breaks.

The motion (breathing, swaying, bouncing, sparkles, hearts, and so on) is done by the app with CSS. You only need the still images.
