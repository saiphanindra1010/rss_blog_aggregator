import type { FeedError } from "@/types/aggregator";

type Props = {
  errors: FeedError[];
};

export function FeedErrorBanner({ errors }: Props) {
  if (errors.length === 0) return null;
  return (
    <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
      <p className="font-medium">
        {errors.length} feed{errors.length === 1 ? "" : "s"} could not be loaded (sources may
        have moved or rate-limited the request). Other sources are shown below.
      </p>
      <ul className="mt-2 max-h-32 list-inside list-disc overflow-y-auto text-sm opacity-90">
        {errors.map((e) => (
          <li key={e.sourceId}>
            <span className="font-medium">{e.sourceName}</span>
            <span className="text-amber-800 dark:text-amber-200/90"> — {e.message}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
