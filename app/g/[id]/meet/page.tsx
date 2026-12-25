import type { Metadata } from "next";
import Link from "next/link";
import { LiveRefresh } from "@/components/client";
import { GoalList } from "@/components/goals";
import { Meeting } from "@/components/meeting";
import { Avatar, Top } from "@/components/ui";
import { getGoals, getMembers, requireGroup } from "@/lib/data";
import { addWeeks, currentWeek } from "@/lib/week";

export const metadata: Metadata = { title: "Meeting" };

export default async function Meet({ params }: { params: Promise<{ id: string }> }) {
  const { user, group } = await requireGroup((await params).id);
  const now = currentWeek(group.timezone);
  const last = addWeeks(now, -1);
  const [members, goals] = await Promise.all([getMembers(group.id, user.id), getGoals(group.id, [now, last])]);
  // Same running order on everyone's screen.
  members.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const of = (id: string, w: string) => goals.filter((g) => g.user_id === id && g.week === w);
  return (
    <main className="wrap">
      <LiveRefresh seconds={5} />
      <Top />
      <div className="stack">
        <p><Link href={`/g/${group.id}`}>← Back to the board</Link></p>
        <h1>{group.name} meeting</h1>
        <Meeting people={members.map((m) => ({
          id: m.id, name: m.name,
          view: <>
            <div className="who"><Avatar name={m.name} image={m.image} /><h2>{m.name}</h2></div>
            <div className="two">
              <div className="stack"><h3>Last week: how did it go?</h3><GoalList goals={of(m.id, last)} empty="No goals last week." /></div>
              <div className="stack"><h3>This week: what’s the plan?</h3><GoalList goals={of(m.id, now)} empty="No goals set yet." /></div>
            </div>
          </>,
        }))} board={`/g/${group.id}`} />
      </div>
    </main>
  );
}
