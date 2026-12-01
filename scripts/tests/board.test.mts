// Checks for the notes wall helpers. Run: npx tsx scripts/tests/board.test.mts
import { BOARD, NOTE, clampPosition, drawOrder, findFreeSpot, hashId, paperIndex, pointInRect, tiltDegrees, topZ, PAPER_COUNT } from "../../src/lib/notes/board";

const results: boolean[] = [];
const check = (name: string, ok: boolean, extra = "") => { results.push(ok); console.log(ok ? "ok  " : "FAIL", name, extra); };

// --- clamping
const maxX = BOARD.width - NOTE.width, maxY = BOARD.height - NOTE.height;
check("inside stays", JSON.stringify(clampPosition(100, 200)) === '{"x":100,"y":200}');
check("negative goes to 0", JSON.stringify(clampPosition(-50, -1)) === '{"x":0,"y":0}');
check("too far goes to the edge", JSON.stringify(clampPosition(99999, 99999)) === JSON.stringify({ x: maxX, y: maxY }));
check("rounds to whole pixels", JSON.stringify(clampPosition(10.6, 3.2)) === '{"x":11,"y":3}');
check("NaN and Infinity are safe", JSON.stringify(clampPosition(Number.NaN, Number.POSITIVE_INFINITY)) === '{"x":0,"y":0}', JSON.stringify(clampPosition(Number.NaN, Number.POSITIVE_INFINITY)));

// --- top of the pile
check("topZ of nothing is 1", topZ([]) === 1);
check("topZ is max + 1", topZ([3, 9, 4]) === 10);

// --- free spot
const s0 = findFreeSpot([], { x: 100, y: 100 });
check("empty board: the spot is the origin", s0.x === 100 && s0.y === 100);
const s1 = findFreeSpot([{ x: 100, y: 100 }], { x: 100, y: 100 });
check("a taken spot is skipped", !(Math.abs(s1.x - 100) < 20 && Math.abs(s1.y - 100) < 20), JSON.stringify(s1));
const placed: { x: number; y: number }[] = [];
for (let i = 0; i < 20; i++) placed.push(findFreeSpot(placed, { x: 400, y: 300 }));
const distinct = new Set(placed.map((p) => `${p.x},${p.y}`)).size;
check("20 new notes in a row all get their own spot", distinct === 20, String(distinct));
check("spots stay inside the board", placed.every((p) => p.x >= 0 && p.y >= 0 && p.x <= maxX && p.y <= maxY));
const nearEdge = findFreeSpot([], { x: 99999, y: 99999 });
check("origin beyond the board is pulled back inside", nearEdge.x <= maxX && nearEdge.y <= maxY);
const crowd = Array.from({ length: 60 }, (_, i) => ({ x: 100 + (i % 10) * 28, y: 100 + Math.floor(i / 10) * 28 }));
const s2 = findFreeSpot(crowd, { x: 100, y: 100 });
check("a crowded board still answers with a valid spot", s2.x >= 0 && s2.y >= 0);

// --- paper and tilt
const id = "3f2b1c9e-8a4d-4f6e-9b7a-1c2d3e4f5a6b";
check("hash is stable", hashId(id) === hashId(id) && hashId(id) !== hashId(id + "x"));
check("paper index is in range and stable", paperIndex(id) >= 0 && paperIndex(id) < PAPER_COUNT && paperIndex(id) === paperIndex(id));
const tilts = Array.from({ length: 300 }, (_, i) => tiltDegrees(`id-${i}`));
check("tilt stays within -2.4..2.4", tilts.every((t) => t >= -2.4 - 1e-9 && t <= 2.4 + 1e-9), `${Math.min(...tilts)}..${Math.max(...tilts)}`);
check("all paper colors get used", new Set(Array.from({ length: 200 }, (_, i) => paperIndex(`n-${i}`))).size === PAPER_COUNT);

// --- hit test
const r = { left: 10, top: 10, right: 50, bottom: 50 };
check("point in rect", pointInRect({ x: 20, y: 20 }, r) && !pointInRect({ x: 60, y: 20 }, r) && pointInRect({ x: 10, y: 50 }, r));

// --- reading order
const order = drawOrder([
  { board_z: 3, note_date: "2026-01-01", created_at: "a" },
  { board_z: 1, note_date: "2026-02-01", created_at: "b" },
  { board_z: 1, note_date: "2026-01-01", created_at: "c" },
]).map((n) => n.created_at).join("");
check("draw order: z, then date, then written time", order === "cba", order);

const failed = results.filter((x) => !x).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);