import { promises as fs } from "fs";
import path from "path";

import { aggregateFeeds, type AggregateResult } from "@/lib/aggregate";

/**
 * Two-tier cache for the feed aggregator:
 *
 *  1. **In-memory** (per process). Aggregation walks ~50 feeds in parallel and
 *     is gated by the slowest one, so without this every topic/range switch
 *     pays that cost again. Concurrent callers share the same in-flight Promise.
 *
 *  2. **Disk** (`.next/cache/feed-aggregate.json`). Survives dev restarts and
 *     `next build` invocations. On the first request after a cold start we
 *     hydrate from disk and serve immediately, kicking off a background refresh
 *     (stale-while-revalidate). The user only ever waits for the network on a
 *     true first run or when disk data is older than `STALE_OK_MS`.
 *
 * `unstable_cache` was tried earlier and rejected: a single bad fetch poisoned
 * the cache for minutes ("0 of 0" for everyone). We avoid that by giving empty
 * results a short TTL, never persisting them to disk, and dropping the cache
 * entry on errors.
 */
const SUCCESS_TTL_MS = 5 * 60 * 1000;
const EMPTY_TTL_MS = 30 * 1000;
const STALE_OK_MS = 24 * 60 * 60 * 1000;

const CACHE_FILE = path.join(
  process.cwd(),
  ".next",
  "cache",
  "feed-aggregate.json"
);

type Entry = { promise: Promise<AggregateResult>; expiresAt: number };
type DiskRecord = { savedAt: number; result: AggregateResult };

let cache: Entry | null = null;
let diskHydrated = false;

async function readDisk(): Promise<DiskRecord | null> {
  try {
    const raw = await fs.readFile(CACHE_FILE, "utf8");
    return JSON.parse(raw) as DiskRecord;
  } catch {
    return null;
  }
}

async function writeDisk(result: AggregateResult): Promise<void> {
  if (result.items.length === 0) return;
  try {
    await fs.mkdir(path.dirname(CACHE_FILE), { recursive: true });
    await fs.writeFile(
      CACHE_FILE,
      JSON.stringify({ savedAt: Date.now(), result } satisfies DiskRecord)
    );
  } catch {
    /* disk write failures shouldn't kill the request */
  }
}

function trackForeground(promise: Promise<AggregateResult>): Entry {
  const entry: Entry = { promise, expiresAt: Date.now() + SUCCESS_TTL_MS };
  cache = entry;
  promise.then(
    (r) => {
      if (cache === entry) {
        cache.expiresAt =
          Date.now() + (r.items.length > 0 ? SUCCESS_TTL_MS : EMPTY_TTL_MS);
      }
      void writeDisk(r);
    },
    () => {
      if (cache === entry) cache = null;
    }
  );
  return entry;
}

function refreshInBackground(): void {
  const refresh = aggregateFeeds();
  refresh.then(
    (r) => {
      if (r.items.length > 0) {
        cache = {
          promise: Promise.resolve(r),
          expiresAt: Date.now() + SUCCESS_TTL_MS,
        };
        void writeDisk(r);
      }
    },
    () => {
      /* keep serving stale; the next request will retry */
    }
  );
}

export async function getAggregatedCached(): Promise<AggregateResult> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) return cache.promise;

  if (!diskHydrated) {
    diskHydrated = true;
    const disk = await readDisk();
    if (disk && now - disk.savedAt < STALE_OK_MS && disk.result.items.length > 0) {
      cache = {
        promise: Promise.resolve(disk.result),
        expiresAt: now + SUCCESS_TTL_MS,
      };
      refreshInBackground();
      return disk.result;
    }
  }

  return trackForeground(aggregateFeeds()).promise;
}
