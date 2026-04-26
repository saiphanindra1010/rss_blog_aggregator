import { getAggregatedCached } from "@/lib/aggregate-cached";
import {
  filterItemsByDateRange,
  parseDateRangeState,
  rangeLabel,
} from "@/lib/date-range";
import { parseTopicParam } from "@/lib/parse-topic";
import { FilterBar } from "@/components/FilterBar";
import { FeedErrorBanner } from "@/components/FeedErrorBanner";
import { ContributeBanner } from "@/components/ContributeBanner";
import { FeedGrid } from "@/components/FeedGrid";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getTopicLabel } from "@/data/topics";
import type { AggregatedItem, TopicId } from "@/types/aggregator";
import type { Metadata } from "next";

/** Avoid fetching every feed during `next build`; content loads on each request. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Engineering blog reader",
  description:
    "Aggregated engineering RSS, tagged by concept (AI, distributed systems, data, etc.) with simple rules—no API required.",
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function filterByTopic(items: AggregatedItem[], topic: TopicId | undefined) {
  if (!topic) return items;
  return items.filter((i) => i.topicIds.includes(topic));
}

function parseSourcesParam(val: string | string[] | undefined): string[] {
  if (!val) return [];
  const s = Array.isArray(val) ? val[0] : val;
  return s.split(",").filter(Boolean);
}

export default async function Home({ searchParams }: PageProps) {
  const sp = await searchParams;
  const topic = parseTopicParam(sp.topic);
  const rangeState = parseDateRangeState(sp);
  const activeSources = parseSourcesParam(sp.sources);
  const rangeNavKey =
    rangeState.id === "custom"
      ? `c-${rangeState.from}-${rangeState.to}`
      : rangeState.id;
      
  const { items: raw, errors } = await getAggregatedCached();
  const afterDate = filterItemsByDateRange(raw, rangeState);
  const afterSources = activeSources.length > 0 
    ? afterDate.filter(i => activeSources.includes(i.sourceId))
    : afterDate;
  const items = filterByTopic(afterSources, topic);
  const activeTopic: TopicId | "all" = topic ?? "all";

  return (
    <div className="min-h-screen bg-white text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
      <div className="mx-auto max-w-400 px-4 py-10 sm:px-6 lg:py-16 lg:px-8">
        <header className="mb-8 lg:mb-10 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-sky-600 dark:text-sky-400">
              RSS reader
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
              Engineering blog aggregator
            </h1>
          </div>
          <ThemeToggle />
        </header>

        <div className="mb-8 border-y border-zinc-200 bg-zinc-50/50 px-2 py-4 dark:border-zinc-800 dark:bg-zinc-800/50">
          <div className="mx-auto max-w-400 px-2 sm:px-4 lg:px-6">
            <FilterBar
              activeTopic={activeTopic}
              rangeState={rangeState}
              activeSources={activeSources}
            />
          </div>
        </div>

        <div className="mb-4 flex flex-col mx-auto max-w-400 px-4 sm:px-6 lg:px-8">
          <div className="min-w-0 flex-1">
        <p className="mb-6 text-sm text-zinc-500 dark:text-zinc-400">
          Showing {items.length} of {afterDate.length} article{items.length === 1 ? "" : "s"} in{" "}
          {rangeLabel(rangeState)}
          {topic ? ` · topic “${getTopicLabel(topic)}”` : ""}
          {activeSources.length > 0 ? ` · ${activeSources.length} companies` : ""}
        </p>

        {/* <FeedErrorBanner errors={errors} /> */}
        <ContributeBanner />
        <FeedGrid
          items={items}
          unfilteredCount={afterSources.length}
          fetchedItemCount={raw.length}
          feedErrorCount={errors.length}
          activeTopic={activeTopic}
        />
          </div>
        </div>
        {/* <footer className="mt-12 border-t border-zinc-200 pt-6 text-sm text-zinc-500 dark:border-zinc-800">
          <p>
            Feed URLs:{" "}
            <code className="rounded bg-zinc-200 px-1.5 py-0.5 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
              src/data/sources.ts
            </code>
            . To use an LLM for tagging later, I will replace this later if needed{" "}
            <code className="rounded bg-zinc-200 px-1.5 py-0.5 dark:bg-zinc-800">classifyTopics</code> with
            an API call.
          </p>
        </footer> */}
      </div>
    </div>
  );
}