import { BLOG_SOURCES } from "@/data/sources";
import { classifyTopics } from "@/lib/classify-topics";
import { loadFeedFromSource } from "@/lib/load-feed";
import type { AggregatedItem, FeedError } from "@/types/aggregator";

const MAX_PER_SOURCE = 12;

function stripHtml(s: string): string {
  return s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function coerceText(v: unknown): string | null {
  if (v == null) return null;
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "object" && v !== null && "_" in (v as object)) {
    const inner = (v as { _?: unknown })._;
    if (typeof inner === "string" && inner.trim()) return inner.trim();
  }
  return null;
}

function toIsoDate(m: object): string | null {
  const o = m as Record<string, unknown>;
  const tryParse = (s: string) => {
    const date = new Date(s);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString();
  };
  for (const key of [
    "isoDate",
    "pubDate",
    "date",
    "updated",
    "published",
    "dc:date",
  ] as const) {
    const t = coerceText(o[key]);
    if (t) {
      const iso = tryParse(t);
      if (iso) return iso;
    }
  }
  return null;
}

export type AggregateResult = {
  items: AggregatedItem[];
  errors: FeedError[];
};

function itemKey(
  sourceId: string,
  link: string | undefined,
  title: string | undefined
): string {
  return `${sourceId}:${link ?? "nolink"}:${title ?? "notitle"}`;
}

export async function aggregateFeeds(): Promise<AggregateResult> {
  const sources = BLOG_SOURCES;

  const settled = await Promise.allSettled(
    sources.map((source) => loadFeedFromSource(source))
  );

  const errors: FeedError[] = [];
  const items: AggregatedItem[] = [];

  for (let i = 0; i < settled.length; i++) {
    const r = settled[i];
    const source = sources[i];

    if (r.status === "rejected") {
      const err = r.reason;
      const message =
        err instanceof Error
          ? err.message
          : typeof err === "string"
            ? err
            : "Unknown error";
      errors.push({
        sourceId: source.id,
        sourceName: source.name,
        message,
      });
      continue;
    }

    const feed = r.value;
    const list = (feed.items ?? []).slice(0, MAX_PER_SOURCE);
    for (const it of list) {
      const link = (it.link ?? it.guid ?? "").toString() || source.homeUrl;
      const title = (it.title ?? "Untitled").toString();
      const publishedAt = toIsoDate(it as object);
      const meta = it as {
        contentSnippet?: string;
        content?: string;
        summary?: string;
      };
      const content =
        meta.contentSnippet || meta.content || meta.summary || "";
      const summary = stripHtml(String(content)).slice(0, 400);

      const topicIds = classifyTopics(title, summary);
      items.push({
        id: itemKey(source.id, link, title),
        title,
        link,
        publishedAt,
        summary,
        sourceId: source.id,
        sourceName: source.name,
        topicIds,
      });
    }
  }

  items.sort((a, b) => {
    const ta = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
    const tb = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
    return tb - ta;
  });

  return { items, errors };
}
