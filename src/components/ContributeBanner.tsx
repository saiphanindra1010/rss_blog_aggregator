import { GitPullRequest } from "lucide-react";

export function ContributeBanner() {
  return (
    <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sky-950 dark:border-sky-900/50 dark:bg-sky-950/20 dark:text-sky-100 sm:flex-row sm:items-center">
      <div className="text-sm">
        <p className="font-medium">Know an interesting engineering blog?</p>
        <p className="mt-0.5 opacity-90">
          Feel free to contribute and add more sources to the aggregator.
        </p>
      </div>
      <a
        href="https://github.com/saiphanindra1010/rss_blog_aggregator"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex shrink-0 items-center justify-center rounded-md bg-sky-100 px-3 py-1.5 text-sm font-medium text-sky-900 transition-colors hover:bg-sky-200 dark:bg-sky-900 dark:text-sky-100 dark:hover:bg-sky-800"
      >
        <GitPullRequest className="mr-2 h-4 w-4" />
        Contribute on GitHub
      </a>
    </div>
  );
}
