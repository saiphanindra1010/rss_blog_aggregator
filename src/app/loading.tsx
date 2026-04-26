export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-3">
          <div className="h-4 w-24 animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-10 w-2/3 max-w-md animate-pulse rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-16 max-w-2xl animate-pulse rounded bg-zinc-200/80 dark:bg-zinc-800" />
        </div>
        <p className="mb-6 text-sm text-zinc-600 dark:text-zinc-400">
          Loading articles…
        </p>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="h-64 w-full shrink-0 animate-pulse rounded-xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900/40 lg:sticky lg:top-6 lg:w-56" />
          <div className="min-w-0 flex-1">
            <ul className="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <li
                  key={i}
                  className="h-40 animate-pulse rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950"
                />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
