import Link from "next/link";
import { acceptInvite, declineInvite } from "@/app/actions";
import { CreateGroup } from "@/components/client";
import { InstallButton } from "@/components/install";
import { GoalList } from "@/components/goals";
import { GoogleButton, Top } from "@/components/ui";
import { APP_NAME } from "@/lib/brand";
import { getUser } from "@/lib/data";
import { q } from "@/lib/db";
import { safePath } from "@/lib/path";
import { currentWeek, weekLabel } from "@/lib/week";

type Row = { id: string; name: string; timezone: string; people: number };

const sample = [
  { title: "Send the proposal", category: "Work", done: true },
  { title: "Run three times", category: "Fitness", done: true },
  { title: "Ship the landing page", category: "Side project", done: false },
].map((g, i) => ({ ...g, id: String(i), user_id: "", week: "", optional: false }));

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await getUser();
  const sp = await searchParams;
  if (!user) return (
    <main className="wrap">
      <header className="top"><span className="brand">{APP_NAME}</span></header>
      <div className="hero">
        <div className="stack">
          <h1>Three goals a week, and people who ask about them.</h1>
          <p className="lead soft">Start a group with friends or colleagues. Everyone sets their goals, everyone sees them, and you go through them together when you meet.</p>
          {sp.error && <p className="msg error" role="alert">Google sign-in didn’t finish. Try again.</p>}
          <div className="row"><GoogleButton next={safePath(sp.next)} /><InstallButton /></div>
          <p className="soft"><Link href="/privacy">Privacy</Link></p>
        </div>
        <section className="card" aria-label="Example week">
          <div className="who"><h2 className="grow">An example week</h2><span className="score">2 of 3</span></div>
          <GoalList goals={sample} empty="" />
        </section>
      </div>
    </main>
  );

  const [groups, invites] = await Promise.all([
    q<Row>(`select g.id, g.name, g.timezone, (select count(*)::int from memberships where group_id = g.id) as people
      from groups g join memberships m on m.group_id = g.id where m.user_id = $1 order by m.joined_at`, [user.id]),
    q<{ id: string; name: string; inviter: string | null }>(`select g.id, g.name, u.name as inviter from email_invites i join groups g on g.id = i.group_id
      left join users u on u.id = i.invited_by where i.email = $1
      and not exists (select 1 from memberships m where m.group_id = g.id and m.user_id = $2) order by i.created_at`, [user.email, user.id]),
  ]);
  const progress = await Promise.all(groups.map(async (g) => (await q<{ any: number; total: number; done: number }>(
    `select count(*)::int as any, (count(*) filter (where not optional))::int as total,
     (count(*) filter (where done and not optional))::int as done from goals
     join memberships using (group_id, user_id) where group_id = $1 and week = $2`, [g.id, currentWeek(g.timezone)]))[0]));

  return (
    <main className="wrap narrow">
      <Top />
      <div className="stack">
        <div className="row"><h1 className="grow">Your groups</h1><InstallButton /></div>
        {invites.map((i) => (
          <section key={i.id} className="card stack">
            <h2>{i.inviter ?? "Someone"} invited you to {i.name}</h2>
            <div className="row">
              <form action={acceptInvite}><input type="hidden" name="group" value={i.id} /><button className="btn main">Join group</button></form>
              <form action={declineInvite}><input type="hidden" name="group" value={i.id} /><button className="btn">Decline</button></form>
            </div>
          </section>
        ))}
        {groups.map((g, i) => {
          const { any, total, done } = progress[i];
          return (
            <Link key={g.id} href={`/g/${g.id}`} className="card group">
              <h2>{g.name}</h2>
              <div className="bar" aria-hidden><i style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
              <p className="soft">{g.people} {g.people === 1 ? "person" : "people"}, {total ? `${done} of ${total} goals done` : any ? "only optional goals" : "no goals yet"} for {weekLabel(currentWeek(g.timezone))}</p>
            </Link>
          );
        })}
        <section className="card stack">
          <h2>{groups.length ? "Start another group" : "Start your first group"}</h2>
          {!groups.length && <p className="soft">Name it, set your goals, then invite people. If someone already has a group, ask them for the invite link.</p>}
          <CreateGroup />
        </section>
      </div>
    </main>
  );
}
