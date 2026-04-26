import { NextResponse } from "next/server";
import { getAggregatedCached } from "@/lib/aggregate-cached";
import {
  filterItemsByDateRange,
  parseDateRangeState,
} from "@/lib/date-range";
import { parseTopicParam } from "@/lib/parse-topic";
import type { AggregatedItem, TopicId } from "@/types/aggregator";
import { escapeXml } from "@/lib/xml";

export const dynamic = "force-dynamic";

const ATOM_NS = "http://www.w3.org/2005/Atom";
const MAX_ITEMS = 200;

function buildAtomXml(
  requestUrl: string,
  items: { title: string; link: string; publishedAt: string | null; id: string; sourceName: string; summary: string }[]
) {
  const self = new URL("/feed.xml", new URL(requestUrl).origin);
  const updated =
    items[0]?.publishedAt ?? new Date().toISOString();
  const entries = items
    .map((e) => {
      const when = e.publishedAt
        ? new Date(e.publishedAt).toISOString()
        : new Date().toISOString();
      return `  <entry>
    <title>${escapeXml(e.title)}</title>
    <link href="${escapeXml(e.link)}" />
    <id>${escapeXml(e.id)}</id>
    <updated>${when}</updated>
    <summary type="text">${escapeXml((e.sourceName + ": " + (e.summary || e.title)).slice(0, 2000))}</summary>
  </entry>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="${ATOM_NS}">
  <title>${escapeXml("Engineering blogs aggregate")}</title>
  <link href="${self.href}" rel="self" type="application/atom+xml" />
  <updated>${updated}</updated>
  <id>${self.href}#main</id>
  <subtitle>Aggregated engineering blog feed</subtitle>
${entries}
</feed>`;
}

function filterByTopic(items: AggregatedItem[], topic: TopicId | undefined) {
  if (!topic) return items;
  return items.filter((i) => i.topicIds.includes(topic));
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const topic = parseTopicParam(url.searchParams.get("topic") ?? undefined);
  const rangeState = parseDateRangeState(
    Object.fromEntries(url.searchParams.entries())
  );
  const { items: raw } = await getAggregatedCached();
  const afterDate = filterItemsByDateRange(raw, rangeState);
  const afterTopic = filterByTopic(afterDate, topic);
  const body = buildAtomXml(
    request.url,
    afterTopic.slice(0, MAX_ITEMS).map((i) => ({
      title: i.title,
      link: i.link,
      publishedAt: i.publishedAt,
      id: i.id,
      sourceName: i.sourceName,
      summary: i.summary,
    }))
  );
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/atom+xml; charset=utf-8",
      "Cache-Control": "s-maxage=1800, stale-while-revalidate",
    },
  });
}
