"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";
import { DEFAULT_GOALS, MAX_GOALS } from "@/lib/categories";
import { findGroup, getUser, isUuid, type Group } from "@/lib/data";
import { q, tx } from "@/lib/db";
import { safePath } from "@/lib/path";
import { addWeeks, currentWeek, isTimezone, isWeek } from "@/lib/week";

export type Result = { error?: string; ok?: string } | null;

const text = (f: FormData, key: string, max: number) =>
  String(f.get(key) ?? "").replace(/\s+/g, " ").trim().slice(0, max);
/** Like text(), but keeps line breaks, with at most one blank line in a row. */
const multiline = (f: FormData, key: string, max: number) =>
  String(f.get(key) ?? "").replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max).trimEnd();
const newCode = () => randomBytes(12).toString("base64url");
const GONE = "You’re no longer in this group.";

async function me() {
  const user = await getUser();
  if (!user) redirect("/");
  return user;
}

async function access(f: FormData) {
  const user = await me();
  const group = await findGroup(f.get("group"), user.id);
  return group ? { user, group } : null;
}

const canPlan = (group: Group, week: string) => {
  const now = currentWeek(group.timezone);
  return week === now || week === addWeeks(now, 1);
};

export async function login(f: FormData) {
  await signIn("google", { redirectTo: safePath(f.get("next")) });
}
export async function logout() {
  await signOut({ redirectTo: "/" });
}

// Groups

export async function createGroup(_: Result, f: FormData): Promise<Result> {
  const user = await me();
  const name = text(f, "name", 60);
  if (!name) return { error: "Give the group a name." };
  const tz = text(f, "timezone", 60);
  const id = await tx(async (c) => {
    const { rows } = await c.query("insert into groups (name, timezone, invite_code) values ($1, $2, $3) returning id",
      [name, tz && isTimezone(tz) ? tz : "UTC", newCode()]);
    await c.query("insert into memberships (group_id, user_id, role, goals_per_week) values ($1, $2, 'owner', $3)",
      [rows[0].id, user.id, DEFAULT_GOALS]);
    return rows[0].id as string;
  });
  redirect(`/g/${id}`);
}

export async function renameGroup(_: Result, f: FormData): Promise<Result> {
  const a = await access(f);
  if (!a) return { error: GONE };
  if (a.group.role !== "owner") return { error: "Only the owner can rename the group." };
  const name = text(f, "name", 60);
  if (!name) return { error: "Give the group a name." };
  await q("update groups set name = $2 where id = $1", [a.group.id, name]);
  revalidatePath("/", "layout");
  return { ok: "Renamed." };
}

export async function deleteGroup(f: FormData) {
  const a = await access(f);
  if (a?.group.role === "owner") await q("delete from groups where id = $1", [a.group.id]);
  redirect("/");
}

// People

export async function joinByCode(f: FormData) {
  const user = await me();
  const [g] = await q<{ id: string }>("select id from groups where invite_code = $1", [String(f.get("code") ?? "")]);
  if (!g) redirect("/");
  await join(g.id, user.id, user.email);
  redirect(`/g/${g.id}`);
}

export async function acceptInvite(f: FormData) {
  const user = await me();
  const id = f.get("group");
  if (!isUuid(id)) redirect("/");
  const [inv] = await q("select 1 from email_invites where group_id = $1 and email = $2", [id, user.email]);
  if (!inv) redirect("/");
  await join(id, user.id, user.email);
  redirect(`/g/${id}`);
}

export async function declineInvite(f: FormData) {
  const user = await me();
  const id = f.get("group");
  if (isUuid(id)) await q("delete from email_invites where group_id = $1 and email = $2", [id, user.email]);
  revalidatePath("/");
}

async function join(groupId: string, userId: string, email: string) {
  await tx(async (c) => {
    await c.query("insert into memberships (group_id, user_id, goals_per_week) values ($1, $2, $3) on conflict do nothing",
      [groupId, userId, DEFAULT_GOALS]);
    await c.query("delete from email_invites where group_id = $1 and email = $2", [groupId, email]);
  });
}

export async function inviteEmail(_: Result, f: FormData): Promise<Result> {
  const a = await access(f);
  if (!a) return { error: GONE };
  const email = text(f, "email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "That doesn’t look like an email address." };
  const [already] = await q("select 1 from memberships m join users u on u.id = m.user_id where m.group_id = $1 and u.email = $2",
    [a.group.id, email]);
  if (already) return { error: "They’re already in this group." };
  await q("insert into email_invites (group_id, email, invited_by) values ($1, $2, $3) on conflict do nothing",
    [a.group.id, email, a.user.id]);
  revalidatePath(`/g/${a.group.id}/people`);
  return { ok: `${email} will see the invite when they sign in. Send them the link too: no email goes out.` };
}

export async function cancelInvite(f: FormData) {
  const a = await access(f);
  if (!a) redirect("/");
  await q("delete from email_invites where group_id = $1 and email = $2", [a.group.id, String(f.get("email") ?? "")]);
  revalidatePath(`/g/${a.group.id}/people`);
}

export async function resetLink(f: FormData) {
  const a = await access(f);
  if (!a) redirect("/");
  if (a.group.role === "owner") await q("update groups set invite_code = $2 where id = $1", [a.group.id, newCode()]);
  revalidatePath(`/g/${a.group.id}/people`);
}

export async function removeMember(f: FormData) {
  const a = await access(f);
  if (!a) redirect("/");
  const target = f.get("user");
  if (a.group.role === "owner" && isUuid(target) && target !== a.user.id) {
    await tx(async (c) => {
      await c.query("delete from memberships where group_id = $1 and user_id = $2", [a.group.id, target]);
      // They may still have the old link, so it stops working.
      await c.query("update groups set invite_code = $2 where id = $1", [a.group.id, newCode()]);
    });
  }
  revalidatePath(`/g/${a.group.id}`, "layout");
}

export async function leaveGroup(f: FormData) {
  const a = await access(f);
  if (!a) redirect("/");
  await tx(async (c) => {
    // Lock the group so two people leaving at once cannot leave it without an owner.
    await c.query("select 1 from groups where id = $1 for update", [a.group.id]);
    await c.query("delete from memberships where group_id = $1 and user_id = $2", [a.group.id, a.user.id]);
    const { rows } = await c.query("select user_id, role from memberships where group_id = $1 order by joined_at, user_id", [a.group.id]);
    if (!rows.length) await c.query("delete from groups where id = $1", [a.group.id]);
    else if (!rows.some((r) => r.role === "owner"))
      await c.query("update memberships set role = 'owner' where group_id = $1 and user_id = $2", [a.group.id, rows[0].user_id]);
  });
  redirect("/");
}

// Goals

export async function setGoalCount(_: Result, f: FormData): Promise<Result> {
  const a = await access(f);
  if (!a) return { error: GONE };
  const n = Number(f.get("count"));
  if (!Number.isInteger(n) || n < 1 || n > MAX_GOALS) return { error: `Pick a number from 1 to ${MAX_GOALS}.` };
  await q("update memberships set goals_per_week = $3 where group_id = $1 and user_id = $2", [a.group.id, a.user.id, n]);
  revalidatePath(`/g/${a.group.id}`, "layout");
  return { ok: "Saved." };
}

export async function saveGoal(_: Result, f: FormData): Promise<Result> {
  const a = await access(f);
  if (!a) return { error: GONE };
  const title = multiline(f, "title", 140);
  const picked = text(f, "category", 30);
  const category = picked === "custom" ? text(f, "custom", 30) : picked;
  const optional = f.get("optional") === "on";
  if (!title) return { error: "Write the goal first." };
  if (!category) return { error: picked === "custom" ? "Name your category." : "Pick a category." };

  const id = f.get("id");
  if (id) {
    if (!isUuid(id)) return { error: "That goal is gone." };
    const rows = await q("update goals set title = $4, category = $5, optional = $6 where id = $1 and group_id = $2 and user_id = $3 returning id",
      [id, a.group.id, a.user.id, title, category, optional]);
    if (!rows.length) return { error: "That goal is gone." };
  } else {
    const week = f.get("week");
    if (!isWeek(week) || !canPlan(a.group, week)) return { error: "You can only add goals to this week or next week." };
    const added = await tx(async (c) => {
      // Locking the membership keeps two quick taps from going over the limit.
      const { rows: [m] } = await c.query("select goals_per_week from memberships where group_id = $1 and user_id = $2 for update",
        [a.group.id, a.user.id]);
      if (!m) return false;
      const { rowCount } = await c.query(
        `insert into goals (group_id, user_id, week, title, category, optional) select $1, $2, $3, $4, $5, $7
         where (select count(*) from goals where group_id = $1 and user_id = $2 and week = $3) < $6`,
        [a.group.id, a.user.id, week, title, category, m.goals_per_week, optional]);
      return rowCount === 1;
    });
    if (!added) return { error: "Your week is full. Raise your weekly number to add more." };
  }
  revalidatePath(`/g/${a.group.id}`, "layout");
  return { ok: "Saved." };
}

export async function toggleGoal(group: string, id: string, done: boolean) {
  const user = await me();
  if (!isUuid(id) || !(await findGroup(group, user.id))) return;
  await q("update goals set done = $4 where id = $1 and group_id = $2 and user_id = $3", [id, group, user.id, done === true]);
  revalidatePath(`/g/${group}`, "layout");
}

export async function deleteGoal(f: FormData) {
  const a = await access(f);
  if (!a) redirect("/");
  const id = f.get("id");
  if (isUuid(id)) await q("delete from goals where id = $1 and group_id = $2 and user_id = $3", [id, a.group.id, a.user.id]);
  revalidatePath(`/g/${a.group.id}`, "layout");
}

/** Copies last week's unfinished goals into the free slots of the given week. */
export async function carryOver(f: FormData) {
  const a = await access(f);
  if (!a) redirect("/");
  const week = f.get("week");
  if (!isWeek(week) || !canPlan(a.group, week)) return;
  await tx(async (c) => {
    const { rows: [m] } = await c.query("select goals_per_week from memberships where group_id = $1 and user_id = $2 for update",
      [a.group.id, a.user.id]);
    if (!m) return;
    await c.query(
      `insert into goals (group_id, user_id, week, title, category, optional)
       select group_id, user_id, $3::date, title, category, optional from goals old
       where group_id = $1 and user_id = $2 and week = $4 and not done
         and not exists (select 1 from goals n where n.group_id = $1 and n.user_id = $2 and n.week = $3 and n.title = old.title)
       order by created_at, id
       limit greatest(0, $5::int - (select count(*) from goals where group_id = $1 and user_id = $2 and week = $3))`,
      [a.group.id, a.user.id, week, addWeeks(week, -1), m.goals_per_week]);
  });
  revalidatePath(`/g/${a.group.id}`, "layout");
}
