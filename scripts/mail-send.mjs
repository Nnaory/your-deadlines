// Sends a mailbox message from the developer to every existing user (docs/V1_2_PLAN.md section 6).
//
//   npm run mail:send -- supabase/mail/<message>.json            send to every user
//   npm run mail:send -- supabase/mail/<message>.json --to a@b.c  send to one user (for a test)
//   npm run mail:send -- supabase/mail/<message>.json --dry      only check the file and show the SQL
//
// The message file (JSON):
//   { "kind": "update" | "maintenance" | "info",
//     "title_en": "...", "body_en": "...",            required, English
//     "title_id": "...", "body_id": "..." }           optional, Indonesian (falls back to English)
//
// It runs one SQL statement over the existing database connection (`supabase db query --remote`),
// like `db:demo`. No service key is used and nothing is sent from the app. Each user gets their own
// copy, so a user who deletes it removes it for good. Accounts created later get no old messages.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const LIMITS = { title: 120, body: 2000 };
const KINDS = ["update", "maintenance", "info"];

function fail(message) {
  console.error(`mail:send: ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--to");
const toIndex = args.indexOf("--to");
const to = toIndex >= 0 ? args[toIndex + 1] : null;
const dry = args.includes("--dry");
if (!file) fail("give the message file, for example: npm run mail:send -- supabase/mail/v1.2.json");
if (toIndex >= 0 && (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to))) fail("--to needs an email address");

let message;
try {
  message = JSON.parse(readFileSync(file, "utf8"));
} catch (error) {
  fail(`cannot read ${file}: ${error.message}`);
}

const kind = message.kind ?? "info";
if (!KINDS.includes(kind)) fail(`kind must be one of ${KINDS.join(", ")}`);
const text = (key, max, required) => {
  const value = message[key];
  if (value === undefined || value === null || value === "") {
    if (required) fail(`${key} is required`);
    return null;
  }
  if (typeof value !== "string" || !value.trim()) fail(`${key} must be text`);
  if (value.trim().length > max) fail(`${key} is longer than ${max} characters`);
  return value.trim();
};
const fields = {
  title_en: text("title_en", LIMITS.title, true),
  title_id: text("title_id", LIMITS.title, false),
  body_en: text("body_en", LIMITS.body, true),
  body_id: text("body_id", LIMITS.body, false),
};

// Dollar quoting with a random tag that does not appear in the text: no escaping problems.
const values = [kind, fields.title_en, fields.title_id, fields.body_en, fields.body_id, to].filter(Boolean).join("\n");
let tag;
do tag = `m${randomBytes(6).toString("hex")}`;
while (values.includes(tag));
const q = (value) => (value === null ? "null" : `$${tag}$${value}$${tag}$`);

const sql = `with sent as (
  insert into public.mailbox_messages (user_id, kind, title_en, title_id, body_en, body_id)
  select u.id, ${q(kind)}, ${q(fields.title_en)}, ${q(fields.title_id)}, ${q(fields.body_en)}, ${q(fields.body_id)}
  from auth.users u
  ${to ? `where lower(u.email) = lower(${q(to)})` : ""}
  returning 1
)
select count(*) as sent from sent;
`;

console.log(`Message: [${kind}] ${fields.title_en}${fields.title_id ? ` / ${fields.title_id}` : ""}`);
console.log(`To: ${to ?? "every existing user"}`);
if (dry) {
  console.log("\n--dry: nothing was sent. SQL:\n");
  console.log(sql);
  process.exit(0);
}

const path = join(tmpdir(), `mail-send-${tag}.sql`);
writeFileSync(path, sql, "utf8");
try {
  // The Supabase CLI of this project, run with Node directly (no shell, so nothing in the arguments is interpreted).
  const cli = join(process.cwd(), "node_modules", "supabase", "dist", "supabase.js");
  const out = execFileSync(process.execPath, [cli, "db", "query", "--remote", "--yes", "-f", path], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  // The CLI prints a small table with one number, the count of copies sent.
  const match = out.match(/"sent"\s*:\s*"?(\d+)/) ?? out.match(/│\s*(\d+)\s*│/) ?? out.match(/\|\s*(\d+)\s*\|/);
  console.log(match ? `Sent to ${match[1]} user(s).` : out.trim());
  if (to && match && match[1] === "0") console.log("No account has that email. Nothing was sent.");
} catch (error) {
  fail(`the database refused it: ${(error.stderr || error.message || "").toString().trim()}`);
} finally {
  unlinkSync(path);
}
