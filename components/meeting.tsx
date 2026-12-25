"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Person = { id: string; name: string; view: React.ReactNode };

export function Meeting({ people, board }: { people: Person[]; board: string }) {
  const [currentId, setCurrentId] = useState(people[0].id);
  const [minutes, setMinutes] = useState(5);
  const [started, setStarted] = useState<number | null>(null); // when the clock was last started
  const [spent, setSpent] = useState(0); // ms counted before that
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (started === null) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [started]);

  // Someone can leave mid-meeting, so look the person up each time.
  const at = Math.max(0, people.findIndex((p) => p.id === currentId));
  const go = (i: number) => {
    setCurrentId(people[i].id);
    setSpent(0);
    if (started !== null) { setStarted(Date.now()); setNow(Date.now()); }
  };
  const used = spent + (started === null ? 0 : Math.max(0, now - started));
  const left = Math.ceil((minutes * 60_000 - used) / 1000);
  const abs = Math.abs(left);
  const last = at === people.length - 1;

  return (
    <div className="meet">
      <nav className="order" aria-label="Whose turn">
        {people.map((p, i) => <button key={p.id} className="btn" aria-current={i === at ? "step" : undefined} onClick={() => go(i)}>{p.name}</button>)}
      </nav>
      <div className="turn">
        <div className="row">
          <span className={`clock ${left < 0 ? "over" : ""}`} role="timer">{left < 0 && "+"}{Math.floor(abs / 60)}:{String(abs % 60).padStart(2, "0")}</span>
          {started === null
            ? <button className="btn" onClick={() => { const t = Date.now(); setNow(t); setStarted(t); }}>{spent ? "Resume" : "Start"} timer</button>
            : <button className="btn" onClick={() => { setSpent(spent + Date.now() - started); setStarted(null); }}>Pause</button>}
          <label className="row">Minutes each
            <select className="input" style={{ width: "auto" }} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))}>
              {[2, 3, 5, 10, 15].map((m) => <option key={m}>{m}</option>)}
            </select>
          </label>
        </div>
        <div className="row">
          <button className="btn" disabled={at === 0} onClick={() => go(at - 1)}>Previous</button>
          {last ? <Link className="btn main" href={board}>Finish meeting</Link>
            : <button className="btn main" onClick={() => go(at + 1)}>Next: {people[at + 1].name}</button>}
        </div>
      </div>
      <section className="card" aria-live="polite">{people[at].view}</section>
    </div>
  );
}
