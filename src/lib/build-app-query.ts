import type { TopicId } from "@/types/aggregator";
import type { DateRangeState } from "@/lib/date-range";

/** Builds `?` query for home and feed.xml, omitting default 30d for cleaner URLs. */
export function buildAppQueryString(opts: {
  topic: TopicId | "all";
  range: DateRangeState;
  sources?: string[];
}): string {
  const p = new URLSearchParams();
  if (opts.topic !== "all") p.set("topic", opts.topic);
  const { range } = opts;
  if (range.id === "all") p.set("range", "all");
  else if (range.id === "60d") p.set("range", "60d");
  else if (range.id === "90d") p.set("range", "90d");
  else if (range.id === "custom") {
    p.set("range", "custom");
    p.set("from", range.from);
    p.set("to", range.to);
  }
  
  if (opts.sources && opts.sources.length > 0) {
    p.set("sources", opts.sources.join(","));
  }
  
  // 30d: no range param
  return p.toString();
}

export function buildHomeHref(opts: {
  topic: TopicId | "all";
  range: DateRangeState;
  sources?: string[];
}): string {
  const q = buildAppQueryString(opts);
  return q ? `/?${q}` : "/";
}

export function buildFeedXmlHref(opts: {
  topic: TopicId | "all";
  range: DateRangeState;
  sources?: string[];
}): string {
  const q = buildAppQueryString(opts);
  return q ? `/feed.xml?${q}` : "/feed.xml";
}
