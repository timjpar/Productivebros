// A week is identified by its Monday, as YYYY-MM-DD.
const DAY = 86_400_000;
const parse = (d: string) => new Date(`${d}T00:00:00Z`);
const format = (d: Date) => d.toISOString().slice(0, 10);

export function mondayOf(date: string) {
  const d = parse(date);
  return format(new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * DAY));
}

export function currentWeek(timezone: string, now = new Date()) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(now).map((x) => [x.type, x.value]),
  );
  return mondayOf(`${p.year}-${p.month}-${p.day}`);
}

export const addWeeks = (week: string, n: number) => format(new Date(parse(week).getTime() + n * 7 * DAY));

export function isWeek(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = parse(v);
  return !Number.isNaN(d.getTime()) && format(d) === v && mondayOf(v) === v;
}

export function weekLabel(week: string) {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
  return `${f.format(parse(week))} – ${f.format(new Date(parse(week).getTime() + 6 * DAY))}`;
}

export function isTimezone(tz: string) {
  try { new Intl.DateTimeFormat("en-US", { timeZone: tz }); return true; } catch { return false; }
}
