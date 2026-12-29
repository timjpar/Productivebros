"use client";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { createGroup, deleteGoal, inviteEmail, renameGroup, saveGoal, setGoalCount, toggleGoal, type Result } from "@/app/actions";
import { CATEGORIES, MAX_GOALS, categoryKey, isPreset } from "@/lib/categories";
import type { Goal } from "@/lib/data";
import { Category, Check } from "./ui";

const Message = ({ state }: { state: Result }) => (
  <p role="status" className={`msg ${state?.error ? "error" : "ok"}`} hidden={!state}>{state?.error ?? state?.ok}</p>
);

/** Pulls in everyone else's changes while the page is visible. */
export function LiveRefresh({ seconds = 15 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const go = () => { if (document.visibilityState === "visible") router.refresh(); };
    const t = setInterval(go, seconds * 1000);
    document.addEventListener("visibilitychange", go);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", go); };
  }, [router, seconds]);
  return null;
}

export function CreateGroup() {
  const [state, action, busy] = useActionState(createGroup, null);
  return (
    <form action={(f) => { f.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone); action(f); }} className="stack">
      <label className="field">Group name<input className="input" name="name" maxLength={60} required placeholder="Sunday check-in" /></label>
      <Message state={state} />
      <div><button className="btn main" disabled={busy}>Create group</button></div>
    </form>
  );
}

function GoalForm({ group, week, goal, onClose }: { group: string; week: string; goal?: Goal; onClose: () => void }) {
  const [title, setTitle] = useState(goal?.title ?? "");
  const [cat, setCat] = useState(goal ? (isPreset(goal.category) ? goal.category : "custom") : "");
  const [custom, setCustom] = useState(goal && !isPreset(goal.category) ? goal.category : "");
  const [optional, setOptional] = useState(goal?.optional ?? false);
  const [state, action, busy] = useActionState(async (prev: Result, f: FormData) => {
    const r = await saveGoal(prev, f);
    if (r?.ok) onClose();
    return r;
  }, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="group" value={group} />
      <input type="hidden" name="week" value={week} />
      {goal && <input type="hidden" name="id" value={goal.id} />}
      <label className="field">Goal
        <textarea className="input" name="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} required autoFocus placeholder="Run three times"
          rows={title.split("\n").length} onKeyDown={(e) => {
            // Enter saves, Shift+Enter starts a new line.
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
            e.preventDefault();
            if (!busy) e.currentTarget.form?.requestSubmit();
          }} />
      </label>
      <fieldset className="chips">
        <legend>Category</legend>
        {[...CATEGORIES, "custom"].map((c) => (
          <label key={c} className="chip" style={{ "--c": `var(--${categoryKey(c)})` } as React.CSSProperties}>
            <input type="radio" name="category" value={c} checked={cat === c} onChange={() => setCat(c)} required />
            <span className="cat">{c === "custom" ? "Custom" : c}</span>
          </label>
        ))}
      </fieldset>
      {cat === "custom" && (
        <label className="field">Your category
          <input className="input" name="custom" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={30} required placeholder="Guitar" />
        </label>
      )}
      <label className="check">
        <input type="checkbox" name="optional" checked={optional} onChange={(e) => setOptional(e.target.checked)} />
        <span>Optional <span className="soft">(a bonus, not counted in your score)</span></span>
      </label>
      <Message state={state} />
      <div className="row">
        <button className="btn main" disabled={busy}>{goal ? "Save goal" : "Add goal"}</button>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

export function MyGoal({ goal, n }: { goal: Goal & { group: string }; n: number }) {
  const [editing, setEditing] = useState(false);
  const [done, setDone] = useOptimistic(goal.done);
  const [, start] = useTransition();
  if (editing) return (
    <li className="slot form">
      <GoalForm group={goal.group} week={goal.week} goal={goal} onClose={() => setEditing(false)} />
      <form action={deleteGoal}>
        <input type="hidden" name="group" value={goal.group} /><input type="hidden" name="id" value={goal.id} />
        <button className="link">Delete this goal</button>
      </form>
    </li>
  );
  return (
    <li className={`slot ${done ? "is-done" : ""}`}>
      <button className={`num ${done ? "done" : ""}`} aria-pressed={done} aria-label={`Done: ${goal.title}`}
        onClick={() => start(async () => { setDone(!done); await toggleGoal(goal.group, goal.id, !done); })}>
        {done ? <Check /> : n}
      </button>
      <div><p className="title">{goal.title}</p><Category name={goal.category} optional={goal.optional} /></div>
      <button className="link" onClick={() => setEditing(true)} aria-label={`Edit: ${goal.title}`}>Edit</button>
    </li>
  );
}

export function EmptySlot({ group, week, n }: { group: string; week: string; n: number }) {
  const [open, setOpen] = useState(false);
  return open ? <li className="slot form"><GoalForm group={group} week={week} onClose={() => setOpen(false)} /></li> : (
    <li className="slot">
      <span className="num empty" aria-hidden>{n}</span>
      <button className="btn" onClick={() => setOpen(true)}>Add goal {n}</button>
    </li>
  );
}

export function GoalCount({ group, count }: { group: string; count: number }) {
  const [state, action, busy] = useActionState(setGoalCount, null);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="row">
      <input type="hidden" name="group" value={group} />
      <label className="row">Goals I set each week
        <select className="input" style={{ width: "auto" }} name="count" key={count} defaultValue={count} disabled={busy} onChange={() => form.current?.requestSubmit()}>
          {Array.from({ length: MAX_GOALS }, (_, i) => <option key={i + 1}>{i + 1}</option>)}
        </select>
      </label>
      <Message state={state} />
    </form>
  );
}

export function InviteLink({ code }: { code: string }) {
  const [url, setUrl] = useState(`/join/${code}`);
  const [note, setNote] = useState("");
  useEffect(() => { setUrl(`${location.origin}/join/${code}`); setNote(""); }, [code]);
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="row">
      <input ref={input} className="input grow" readOnly value={url} aria-label="Invite link" onFocus={(e) => e.target.select()} />
      <button className="btn main" onClick={async () => {
        try { await navigator.clipboard.writeText(url); setNote("Copied."); }
        catch { input.current?.select(); setNote("Press copy on your keyboard."); }
      }}>Copy link</button>
      <span role="status" className="msg ok">{note}</span>
    </div>
  );
}

export function InviteEmail({ group }: { group: string }) {
  const [state, action, busy] = useActionState(inviteEmail, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="group" value={group} />
      <label className="field">Google account email
        <span className="row"><input className="input grow" type="email" name="email" required maxLength={254} placeholder="friend@gmail.com" />
          <button className="btn" disabled={busy}>Add person</button></span>
      </label>
      <Message state={state} />
    </form>
  );
}

export function RenameGroup({ group, name }: { group: string; name: string }) {
  const [state, action, busy] = useActionState(renameGroup, null);
  return (
    <form action={action} className="stack">
      <input type="hidden" name="group" value={group} />
      <label className="field">Group name
        <span className="row"><input className="input grow" name="name" defaultValue={name} key={name} required maxLength={60} /><button className="btn" disabled={busy}>Rename</button></span>
      </label>
      <Message state={state} />
    </form>
  );
}

/** A submit button that asks first. */
export const ConfirmButton = ({ ask, children, className = "btn bad" }: { ask: string; children: React.ReactNode; className?: string }) => (
  <button className={className} onClick={(e) => { if (!confirm(ask)) e.preventDefault(); }}>{children}</button>
);
