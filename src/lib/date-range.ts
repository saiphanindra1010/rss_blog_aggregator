import type { AggregatedItem } from "@/types/aggregator";

export type DateRangeId = "30d" | "60d" | "90d" | "all" | "custom";

export type DateRangeState =
  | { id: "30d" }
  | { id: "60d" }
  | { id: "90d" }
  | { id: "all" }
  | { id: "custom"; from: string; to: string };

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function firstIsoDayBoundary(fromYmd: string, end: "start" | "end") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fromYmd.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  if (y < 1990 || y > 2100) return null;
  if (end === "start") {
    return Date.UTC(y, mo, d, 0, 0, 0, 0);
  }
  return Date.UTC(y, mo, d, 23, 59, 59, 999);
}

/** Resolves the active time window. `now` is overridable for tests. */
export function getDateRangeWindow(
  state: DateRangeState,
  now = new Date()
): { start: number; end: number } | null {
  const t = now.getTime();
  if (state.id === "all") return null;
  if (state.id === "30d") {
    return { start: t - 30 * MS_PER_DAY, end: t };
  }
  if (state.id === "60d") {
    return { start: t - 60 * MS_PER_DAY, end: t };
  }
  if (state.id === "90d") {
    return { start: t - 90 * MS_PER_DAY, end: t };
  }
  const s = firstIsoDayBoundary(state.from, "start");
  const e = firstIsoDayBoundary(state.to, "end");
  if (s == null || e == null || s > e) return { start: t - 30 * MS_PER_DAY, end: t };
  return { start: s, end: e };
}

export function filterItemsByDateRange(
  items: AggregatedItem[],
  state: DateRangeState,
  now = new Date()
): AggregatedItem[] {
  const w = getDateRangeWindow(state, now);
  if (!w) return items;
  return items.filter((i) => {
    // Feeds that omit or mis-parse dates would otherwise vanish in “Last 30 days”.
    if (!i.publishedAt) return true;
    const p = new Date(i.publishedAt).getTime();
    if (Number.isNaN(p)) return true;
    return p >= w.start && p <= w.end;
  });
}

type Raw = Record<string, string | string[] | undefined> | null | undefined;

function firstStr(raw: Raw, key: string): string | undefined {
  if (!raw) return undefined;
  const v = raw[key];
  if (Array.isArray(v)) return v[0];
  return v;
}

/**
 * Default when `range` is missing: last 30 days.
 * Custom requires `from` and `to` (YYYY-MM-DD) or we fall back to 30d.
 */
export function parseDateRangeState(raw: Raw): DateRangeState {
  const range = (firstStr(raw, "range") ?? "30d") as string;
  if (range === "all") return { id: "all" };
  if (range === "60d") return { id: "60d" };
  if (range === "90d") return { id: "90d" };
  if (range === "custom") {
    const from = firstStr(raw, "from");
    const to = firstStr(raw, "to");
    if (from && to) return { id: "custom", from, to };
  }
  return { id: "30d" };
}

export function rangeLabel(state: DateRangeState): string {
  switch (state.id) {
    case "30d":
      return "Last 30 days";
    case "60d":
      return "Last 2 months";
    case "90d":
      return "Last 3 months";
    case "all":
      return "All time";
    case "custom":
      return `${state.from} – ${state.to}`;
    default:
      return "Last 30 days";
  }
}
