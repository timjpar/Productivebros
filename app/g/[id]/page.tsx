import type { Metadata } from "next";
import Link from "next/link";
import { carryOver } from "@/app/actions";
import { EmptySlot, GoalCount, LiveRefresh, MyGoal } from "@/components/client";
import { GoalList } from "@/components/goals";
import { Avatar, Top } from "@/components/ui";
import { getGoals, getMembers, requireGroup } from "@/lib/data";
import { addWeeks, currentWeek, isWeek, weekLabel } from "@/lib/week";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ week?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await requireGroup((await params).id)).group.name };
}

export default async function Board({ params, searchParams }: Props) {
  const { user, group } = await requireGroup((await params).id);
  const now = currentWeek(group.timezone);
  const next = addWeeks(now, 1);
  const asked = (await searchParams).week;
  const week = isWeek(asked) && asked <= next ? asked : now;
  const before = addWeeks(week, -1);
  const [members, goals] = await Promise.all([getMembers(group.id, user.id), getGoals(group.id, [week, before])]);
  const of = (id: string, w: string) => goals.filter((g) => g.user_id === id && g.week === w);

  const mine = of(user.id, week);
  const editable = week >= now;
  const free = Math.max(0, group.goals_per_week - mine.length);
  const unfinished = of(user.id, before).filter((g) => !g.done && !mine.some((m) => m.title === g.title));
  const href = (w: string) => (w === now ? `/g/${group.id}` : `/g/${group.id}?week=${w}`);
  const name = week === now ? "This week" : week === next ? "Next week" : week === addWeeks(now, -1) ? "Last week" : "Earlier";

  return (
    <main className="wrap">
      <LiveRefresh />
      <Top />
      <div className="head">
        <h1>{group.name}</h1>
        <nav className="row" aria-label="Group">
          <Link className="btn" href={`/g/${group.id}/people`}>People ({members.length})</Link>
          <Link className="btn main" href={`/g/${group.id}/meet`}>Start meeting</Link>
        </nav>
      </div>
      <nav className="weeks" aria-label="Week">
        <Link className="btn" href={href(before)} aria-label="Previous week">←</Link>
        <div><strong>{name}</strong><span className="soft">{weekLabel(week)}</span></div>
        {week < next ? <Link className="btn" href={href(addWeeks(week, 1))} aria-label="Following week">→</Link>
          : <span style={{ width: "2.75rem" }} />}
      </nav>
      <div className="board">
        {members.map((m) => {
          const list = of(m.id, week);
          // Optional goals take a slot but never count against anyone; finished ones show as a bonus.
          const optional = list.filter((g) => g.optional);
          const bonus = optional.filter((g) => g.done).length;
          const done = list.filter((g) => g.done && !g.optional).length;
          const self = m.id === user.id;
          const target = (editable ? Math.max(m.goals_per_week, list.length) : list.length) - optional.length;
          return (
            <section key={m.id} className="card" aria-label={self ? "Your goals" : `${m.name}’s goals`}>
              <div className="who">
                <Avatar name={m.name} image={m.image} />
                <h2 className="grow">{self ? "You" : m.name}</h2>
                {target > 0 && <span className={`score ${done === target ? "full" : ""}`}>{done} of {target}</span>}
                {bonus > 0 && <span className="score full">+{bonus} optional</span>}
              </div>
              {self && (list.length > 0 || editable) ? (
                <ol>
                  {list.map((g, i) => <MyGoal key={g.id} goal={{ ...g, group: group.id }} n={i + 1} />)}
                  {editable && Array.from({ length: free }, (_, i) =>
                    <EmptySlot key={`${week}-${list.length + i}`} group={group.id} week={week} n={list.length + i + 1} />)}
                </ol>
              ) : <GoalList goals={list} empty={editable ? "No goals set yet." : "No goals that week."} />}
              {self && editable && (
                <div className="stack" style={{ marginTop: ".75rem" }}>
                  {free > 0 && unfinished.length > 0 && (
                    <form action={carryOver}>
                      <input type="hidden" name="group" value={group.id} /><input type="hidden" name="week" value={week} />
                      <button className="btn">Bring over {Math.min(free, unfinished.length)} unfinished from {week === now ? "last" : "this"} week</button>
                    </form>
                  )}
                  <GoalCount group={group.id} count={group.goals_per_week} />
                </div>
              )}
            </section>
          );
        })}
        {members.length === 1 && (
          <section className="card stack">
            <h2>It’s just you so far</h2>
            <p className="soft">Everyone you add sees the whole board, and you see theirs.</p>
            <div><Link className="btn" href={`/g/${group.id}/people`}>Add people</Link></div>
          </section>
        )}
      </div>
    </main>
  );
}
