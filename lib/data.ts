import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { q } from "@/lib/db";

export type User = { id: string; name: string; email: string; image: string | null };
export type Goal = { id: string; user_id: string; week: string; title: string; category: string; done: boolean; optional: boolean };
export type Member = { id: string; name: string; image: string | null; role: "owner" | "member"; goals_per_week: number };
export type Group = { id: string; name: string; timezone: string; invite_code: string; role: "owner" | "member"; goals_per_week: number };

export const isUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export const getUser = cache(async (): Promise<User | null> => {
  const id = (await auth())?.user?.id;
  if (!isUuid(id)) return null;
  return (await q<User>("select id, name, email, image from users where id = $1", [id]))[0] ?? null;
});

/** The group, only if this user belongs to it. Every group read and write goes through here. */
export async function findGroup(groupId: unknown, userId: string) {
  if (!isUuid(groupId)) return null;
  return (await q<Group>(
    `select g.id, g.name, g.timezone, g.invite_code, m.role, m.goals_per_week
     from groups g join memberships m on m.group_id = g.id where g.id = $1 and m.user_id = $2`,
    [groupId, userId],
  ))[0] ?? null;
}

export async function requireGroup(groupId: string) {
  const user = await getUser();
  if (!user) redirect("/");
  const group = await findGroup(groupId, user.id);
  if (!group) notFound();
  return { user, group };
}

/** Members with the viewer first, then in the order they joined. */
export const getMembers = (groupId: string, viewerId: string) =>
  q<Member>(
    `select u.id, u.name, u.image, m.role, m.goals_per_week from memberships m join users u on u.id = m.user_id
     where m.group_id = $1 order by (u.id = $2) desc, m.joined_at, u.id`,
    [groupId, viewerId],
  );

export const getGoals = (groupId: string, weeks: string[]) =>
  q<Goal>(
    `select id, user_id, week::text as week, title, category, done, optional from goals
     where group_id = $1 and week = any($2::date[]) order by created_at, id`,
    [groupId, weeks],
  );
