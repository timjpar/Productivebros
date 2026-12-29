// Browser check against a running local build and a throwaway database.
// Usage: BASE=http://localhost:3111 node tests/e2e.mjs [screenshot dir]   (needs DATABASE_URL, AUTH_SECRET and Playwright)
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import pg from "pg";
import { encode } from "next-auth/jwt";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = process.env.BASE ?? "http://localhost:3111", shots = process.argv[2];
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(process.env.DATABASE_URL ?? "")) throw new Error("Refusing to run: DATABASE_URL is not local");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL }); await db.connect();
await db.query("truncate users, groups cascade");
const browser = await chromium.launch(); const errors = [];
const step = (s) => console.log("ok  " + s);
async function person(name, opts = {}) {
  const email = `${name.toLowerCase()}@example.com`;
  const { rows: [u] } = await db.query("insert into users (google_sub,email,name) values ($1,$2,$3) returning id", [name, email, name]);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const value = await encode({ token: { uid: u.id, name, email }, secret: process.env.AUTH_SECRET, salt: "authjs.session-token" });
  await ctx.addCookies([{ name: "authjs.session-token", value, url: BASE }]);
  const page = await ctx.newPage(); page.on("dialog", (d) => d.accept());
  page.on("pageerror", (e) => errors.push(`${name}: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) errors.push(`${name}: ${m.text()}`); });
  return { page, id: u.id, email };
}
const shot = (p, n) => shots && p.screenshot({ path: `${shots}/${n}.png`, fullPage: true });
async function addGoal(p, n, title, cat, custom) {
  await p.getByRole("button", { name: `Add goal ${n}`, exact: true }).click();
  await p.getByLabel("Goal", { exact: true }).fill(title);
  await p.getByRole("radio", { name: cat, exact: true }).check();
  if (custom) await p.getByLabel("Your category").fill(custom);
  if (custom) await shot(p, "form");
  await p.getByRole("button", { name: "Add goal", exact: true }).click();
  await p.getByRole("button", { name: `Done: ${title}` }).waitFor();
}
try {
  const anon = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await anon.goto(BASE); await shot(anon, "landing");
  assert.equal(await anon.getByRole("button", { name: /continue|sign/i }).count(), 1); assert.ok(await anon.getByRole("button", { name: "Download app" }).isVisible());
  let google = ""; await anon.route(/accounts\.google\.com/, (r) => { google = r.request().url(); r.abort(); });
  await anon.getByRole("button", { name: "Continue with Google" }).click();
  await anon.waitForTimeout(1500); assert.match(google, /accounts\.google\.com/); step("Google is the only sign-in, and it goes to Google");

  const tim = await person("Tim"), ana = await person("Ana", { viewport: { width: 390, height: 844 }, colorScheme: "dark" }), eve = await person("Eve");
  const t = tim.page, a = ana.page, e = eve.page;
  await t.goto(BASE); await t.getByLabel("Group name").fill("Sunday check-in"); await t.getByRole("button", { name: "Create group" }).click();
  await t.waitForURL(/\/g\//); const board = t.url(), gid = board.split("/").pop();
  assert.equal(await t.getByRole("button", { name: /^Add goal \d/ }).count(), 3); step("new group defaults to 3 goals");

  await addGoal(t, 1, "Finish client deck", "Work"); await addGoal(t, 2, "Run three times", "Fitness"); await addGoal(t, 3, "Learn two songs", "Custom", "Guitar");
  assert.equal(await t.getByRole("button", { name: /^Add goal \d/ }).count(), 0); assert.ok(await t.getByText("Guitar", { exact: true }).isVisible());
  step("three goals incl. a custom category fill the week");
  await t.getByLabel("Goals I set each week").selectOption("5"); await t.getByRole("button", { name: "Add goal 5" }).waitFor();
  await t.getByLabel("Goals I set each week").selectOption("3"); await t.getByRole("button", { name: "Add goal 4" }).waitFor({ state: "detached" }); step("weekly number can change");
  await t.getByRole("button", { name: "Done: Run three times" }).click(); await t.getByText("1 of 3", { exact: true }).waitFor();
  await t.getByRole("button", { name: "Edit: Finish client deck" }).click(); await t.getByLabel("Goal", { exact: true }).fill("Send client deck");
  await t.getByRole("button", { name: "Save goal" }).click(); await t.getByRole("button", { name: "Done: Send client deck" }).waitFor(); step("tick and edit");

  assert.equal((await e.goto(board)).status(), 404); assert.equal((await e.goto(board + "/people")).status(), 404); assert.equal((await e.goto(board + "/meet")).status(), 404); step("outsiders cannot open the group");
  await anon.unrouteAll(); await anon.goto(board); assert.equal(new URL(anon.url()).pathname, "/"); step("signed-out visitors cannot either");

  await t.goto(board + "/people"); await t.getByLabel("Google account email").fill("ANA@example.com"); await t.getByRole("button", { name: "Add person" }).click();
  await t.getByText("Invited, hasn’t joined yet").waitFor();
  await a.goto(BASE); await a.getByRole("button", { name: "Join group" }).click(); await a.waitForURL(board);
  assert.ok(await a.getByText("Send client deck").isVisible()); assert.equal(await a.getByRole("button", { name: /Send client deck/ }).count(), 0); step("email invite works; Ana sees Tim's goals but cannot change them");
  await addGoal(a, 1, "Read one book chapter", "Learning");
  await t.goto(board + "/people"); const link = await t.getByLabel("Invite link").inputValue(); await shot(t, "people");
  await e.goto(link); await e.getByRole("button", { name: "Join as Eve" }).click(); await e.waitForURL(board); step("invite link works");
  assert.equal(await (await e.goto(board + "/people"), e.getByRole("button", { name: "Remove" })).count(), 0); step("only the owner can remove people");

  await db.query("insert into goals (group_id,user_id,week,title,category,done) select group_id,$1,week-7,'Fix bike','Home',false from goals where user_id=$2 limit 1", [ana.id, tim.id]);
  await a.goto(board); await a.getByRole("button", { name: /Bring over 1 unfinished/ }).click(); await a.getByRole("button", { name: "Done: Fix bike" }).waitFor(); step("carry over unfinished");
  await t.goto(board); await a.getByRole("button", { name: "Done: Fix bike" }).click();
  await t.getByText("1 of 3", { exact: true }).nth(1).waitFor({ timeout: 20000 }); step("changes show up on other people's screens by themselves");
  await shot(t, "board"); await shot(a, "board-mobile");
  assert.ok(await a.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); step("no sideways scroll on a phone");
  await t.goto(board + "/meet"); await t.getByRole("button", { name: "Start timer" }).click(); await t.waitForTimeout(1500); await t.getByText("4:5", { exact: false }).waitFor(); await shot(t, "meet");
  await t.getByRole("button", { name: "Next: Eve" }).click(); await t.getByRole("button", { name: "Next: Tim" }).click(); await t.getByRole("link", { name: "Finish meeting" }).click(); await t.waitForURL(board); step("meeting runs through everyone");
  await a.goto(board + "/meet"); await shot(a, "meet-mobile");
  await t.getByRole("link", { name: "Following week" }).click(); await t.getByText("Next week", { exact: true }).waitFor(); assert.equal(await t.getByRole("button", { name: /^Add goal \d/ }).count(), 3); step("next week can be planned");

  await t.goto(board + "/people"); await t.locator("li", { hasText: "Eve" }).getByRole("button", { name: "Remove" }).click(); await t.locator("li", { hasText: "Eve" }).waitFor({ state: "detached" });
  assert.equal((await e.goto(board)).status(), 404); await e.goto(link); assert.ok(await e.getByText("no longer works").isVisible()); step("removed person loses access and the old link dies");
  await t.getByRole("button", { name: "Leave group" }).click(); await t.waitForURL(BASE + "/");
  const { rows } = await db.query("select user_id, role from memberships where group_id=$1", [gid]); assert.deepEqual(rows, [{ user_id: ana.id, role: "owner" }]); step("when the owner leaves, the next person takes over");
  assert.deepEqual(errors, []); step("no browser errors");
} catch (err) { console.log("Browser errors:", errors); throw err; } finally { await browser.close(); await db.end(); }
