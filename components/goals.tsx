import type { Goal } from "@/lib/data";
import { Category, Check } from "./ui";

/** Someone's goals, read only. */
export function GoalList({ goals, empty }: { goals: Goal[]; empty: string }) {
  if (!goals.length) return <p className="soft">{empty}</p>;
  return <ol>{goals.map((g, i) => (
    <li key={g.id} className={`slot ${g.done ? "is-done" : ""}`}>
      <span className={`num ${g.done ? "done" : ""}`} aria-hidden>{g.done ? <Check /> : i + 1}</span>
      <div><p className="title">{g.title}{g.done && <span className="sr"> (done)</span>}</p><Category name={g.category} optional={g.optional} /></div>
    </li>
  ))}</ol>;
}
