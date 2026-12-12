// Checks for the character's behavior. Run: npx tsx scripts/tests/character.test.mts
import {
  BLUSH_CLICKS, LINE_COUNTS, baseEmotion, groupFor, nextBlinkDelay, nextMomentDelay, pickClickEmotion, pickLineNumber, pickMoment, registerClick,
} from "../../src/lib/character/engine";
import { EMOTIONS } from "../../src/lib/character/emotions";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };

// a small seeded random source, so the checks are repeatable
function seeded(seed: number) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }

// --- base emotion and priority
check("daytime is idle", baseEmotion({ panic: 0, hour: 14, inactive: false }) === "idle");
check("night (00:00 to 04:59) is sleepy", baseEmotion({ panic: 0, hour: 0, inactive: false }) === "sleepy" && baseEmotion({ panic: 0, hour: 4, inactive: false }) === "sleepy");
check("05:00 is awake", baseEmotion({ panic: 0, hour: 5, inactive: false }) === "idle");
check("inactive is sleepy", baseEmotion({ panic: 0, hour: 12, inactive: true }) === "sleepy");
check("panic beats night and inactivity", baseEmotion({ panic: 1, hour: 2, inactive: true }) === "worried");
check("level 2 is angry, also at night and when inactive", baseEmotion({ panic: 2, hour: 14, inactive: false }) === "angry" && baseEmotion({ panic: 2, hour: 2, inactive: true }) === "angry");
check("level 1 stays worried, level 0 is calm again", baseEmotion({ panic: 1, hour: 14, inactive: false }) === "worried" && baseEmotion({ panic: 0, hour: 14, inactive: false }) === "idle");

// --- clicks
const r = registerClick([], 1000);
check("one click does not blush", !r.blush && r.recent.length === 1);
let recent: number[] = [];
let blush = false;
for (let i = 0; i < BLUSH_CLICKS; i++) { const x = registerClick(recent, 1000 + i * 500); recent = x.recent; blush = x.blush; }
check(`${BLUSH_CLICKS} quick clicks blush`, blush);
check("the counter starts over after blushing", recent.length === 0);
recent = []; blush = false;
for (let i = 0; i < BLUSH_CLICKS; i++) { const x = registerClick(recent, 1000 + i * 3000); recent = x.recent; blush = x.blush; }
check("slow clicks (3 s apart) do not blush", !blush);
check("old clicks are forgotten", registerClick([0, 100, 200, 300], 20_000).recent.length === 1);

// --- the click emotion is never the same twice, in every base
let ok = true; const rnd = seeded(7);
for (const base of ["idle", "sleepy", "worried"] as const) {
  let prev: (typeof EMOTIONS)[number] | null = null;
  for (let i = 0; i < 300; i++) {
    const e = pickClickEmotion({ base, previous: prev, blush: false }, rnd);
    if (base !== "worried" && e === prev) ok = false;
    if (base === "worried" && e !== "worried") ok = false;
    prev = e;
  }
}
check("click emotion: never repeats, worried stays worried in panic", ok);
check("angry stays angry on every click, even a blush click (level 2 is never cheerful)", (() => { const g = seeded(5); for (let i = 0; i < 200; i++) { if (pickClickEmotion({ base: "angry", previous: i % 2 ? "angry" : null, blush: i % 3 === 0 }, g) !== "angry") return false; } return true; })());
check("worried stays worried on a blush click too", pickClickEmotion({ base: "worried", previous: null, blush: true }, rnd) === "worried");
check("click emotion can reach happy, waving, thinking, talking", (() => { const seen = new Set<string>(); const g = seeded(3); let p: (typeof EMOTIONS)[number] | null = null; for (let i = 0; i < 200; i++) { p = pickClickEmotion({ base: "idle", previous: p, blush: false }, g); seen.add(p); } return ["happy", "waving", "thinking", "talking"].every((x) => seen.has(x)); })());
check("blush click gives blushing", pickClickEmotion({ base: "idle", previous: "happy", blush: true }, rnd) === "blushing");
check("blush click never repeats blushing", pickClickEmotion({ base: "idle", previous: "blushing", blush: true }, rnd) !== "blushing");
check("a sleepy character can stay sleepy or wake up", (() => { const seen = new Set<string>(); const g = seeded(11); for (let i = 0; i < 100; i++) seen.add(pickClickEmotion({ base: "sleepy", previous: null, blush: false }, g)); return seen.has("sleepy") && seen.has("happy"); })());

// --- random moments
ok = true; let prevM: (typeof EMOTIONS)[number] | null = null; const g2 = seeded(5); const seenM = new Set<string>();
for (let i = 0; i < 200; i++) { const m = pickMoment(prevM, g2); if (m === prevM) ok = false; seenM.add(m); prevM = m; }
check("moments never repeat and use thinking, waving, talking", ok && seenM.size === 3);

// --- lines
ok = true; const g3 = seeded(9);
for (const group of Object.keys(LINE_COUNTS) as (keyof typeof LINE_COUNTS)[]) {
  let last: number | null = null;
  for (let i = 0; i < 200; i++) {
    const n = pickLineNumber(group, last, g3);
    if (n < 1 || n > LINE_COUNTS[group] || n === last) ok = false;
    last = n;
  }
}
check("lines stay inside the bank and never repeat twice in a row", ok);
check("a bank of one line still works", (() => { const saved = LINE_COUNTS.done; (LINE_COUNTS as Record<string, number>).done = 1; const n = pickLineNumber("done", 1, () => 0.5); (LINE_COUNTS as Record<string, number>).done = saved; return n === 1; })());
check("every emotion that speaks has a bank", EMOTIONS.every((e) => LINE_COUNTS[groupFor(e)] > 0));
check("idle and blink borrow the neutral bank", groupFor("idle") === "talking" && groupFor("blink") === "talking" && groupFor("happy") === "happy");

// --- timing
const lo = nextBlinkDelay(() => 0), hi = nextBlinkDelay(() => 0.999);
check("blink every 3 to 6 seconds", lo === 3000 && hi < 6000);
check("random moment every 12 to 30 seconds", nextMomentDelay(() => 0) === 12_000 && nextMomentDelay(() => 0.999) < 30_000);

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
