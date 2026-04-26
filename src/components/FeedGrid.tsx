import { getTopicLabel } from "@/data/topics";
import type { AggregatedItem, TopicId } from "@/types/aggregator";
import { TimelineScrubber } from "./TimelineScrubber";

type Props = {
  items: AggregatedItem[];
  /** Total items in the current date range, before the topic filter. */
  unfilteredCount: number;
  /** All items from feeds before date filtering (for empty-state copy). */
  fetchedItemCount: number;
  feedErrorCount: number;
  activeTopic: TopicId | "all";
};

const dateFmt = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const monthFmt = new Intl.DateTimeFormat("en", {
  month: "long",
  year: "numeric",
});

function formatDate(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return dateFmt.format(d);
}

function getMonthKey(iso: string | null) {
  if (!iso) return "Unknown Date";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown Date";
  return monthFmt.format(d);
}

export function FeedGrid({
  items,
  unfilteredCount,
  fetchedItemCount,
  feedErrorCount,
  activeTopic,
}: Props) {
  if (items.length === 0) {
    const topicBlocked =
      activeTopic !== "all" && unfilteredCount > 0;
    const allFeedsFailed = unfilteredCount === 0 && feedErrorCount > 0;
    const noPostsInDateRange =
      unfilteredCount === 0 && fetchedItemCount > 0 && !allFeedsFailed;
    const message = topicBlocked
      ? `No posts matched the topic “${getTopicLabel(activeTopic)}”. Try “All topics” or pick another tag.`
      : allFeedsFailed
        ? "No articles loaded: every feed failed or was blocked (see the message above the list). Check your network, VPN, or try again later."
        : noPostsInDateRange
          ? "No posts fall in the selected date range. Widen the range (e.g. “All time”) in the sidebar."
          : "No articles in this view. Try another topic or refresh later.";

    return (
      <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50/50 p-8 text-center dark:border-zinc-800 dark:bg-zinc-900/20">
        <p className="max-w-md text-sm text-zinc-500 dark:text-zinc-400">
          {message}
        </p>
      </div>
    );
  }

  const groups: { month: string; id: string; items: AggregatedItem[] }[] = [];
  for (const item of items) {
    const month = getMonthKey(item.publishedAt);
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup.month === month) {
      lastGroup.items.push(item);
    } else {
      groups.push({ month, id: month.replace(/\s+/g, '-'), items: [item] });
    }
  }

  // Generate scrubber labels (e.g. "APR 26" or "DEC 25")
  const scrubberGroups = groups.map(g => {
    const [m, y] = g.month.split(" ");
    return { id: g.id, year: y, month: m.substring(0, 3) };
  });

  return (
    <div className="flex relative">
      <div className="flex flex-1 flex-col gap-12 pr-0 lg:pr-8 xl:pr-12">
        {groups.map((group) => (
          <section key={group.month} id={group.id} className="scroll-mt-24">
            <h3 className="mb-6 sticky top-6 z-20 flex items-center">
              <span className="bg-white/80 pr-4 text-sm font-bold uppercase tracking-wider text-zinc-900 backdrop-blur-md dark:bg-zinc-900/80 dark:text-zinc-100">
                {group.month}
              </span>
              <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            </h3>
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {group.items.map((item) => (
                <li
                  key={item.id}
                  className="group relative flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm transition-all hover:border-zinc-300 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-800/50 dark:hover:border-zinc-700"
                >
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 z-10"
                    aria-label={item.title}
                  />
                  <div className="flex flex-col gap-2">
                    <h2 className="line-clamp-3 text-lg font-semibold tracking-tight text-zinc-900 group-hover:text-sky-600 dark:text-zinc-100 dark:group-hover:text-sky-400">
                      {item.title}
                    </h2>
                    {item.summary ? (
                      <p className="line-clamp-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {item.summary}
                      </p>
                    ) : null}
                  </div>
                  <div className="mt-auto flex flex-col gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800/50">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-medium text-zinc-900 dark:text-zinc-300">
                        {item.sourceName}
                      </span>
                      <span className="h-1 w-1 rounded-full bg-zinc-300 dark:bg-zinc-700" />
                      <time dateTime={item.publishedAt ?? undefined}>
                        {formatDate(item.publishedAt)}
                      </time>
                    </div>
                    {item.topicIds.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {item.topicIds.map((tid) => (
                          <span
                            key={tid}
                            className="rounded-md bg-zinc-100 px-2 py-1 text-[10px] font-medium tracking-wide text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                          >
                            {getTopicLabel(tid)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <TimelineScrubber groups={scrubberGroups} />
    </div>
  );
}