import Parser from "rss-parser";
import type { BlogSource } from "@/types/aggregator";
import { fetchFeedText } from "@/lib/fetch-feed";
import { sanitizeRssXml } from "@/lib/sanitize-rss-xml";

/**
 * Note: do **not** pass `xml2js: { strict: false }` here. rss-parser's recogniser
 * inspects the parsed root keys, and non-strict mode emits a structure that fails
 * the "RSS 1 or 2 / Atom" check for *every* feed (verified against Meta/AWS/AllThings
 * Distributed in 2026-04). The defaults parse the exact same XML correctly.
 */
const parser = new Parser({
  timeout: 30_000,
  maxRedirects: 8,
});

async function parseXmlString(xml: string) {
  try {
    return await parser.parseString(xml);
  } catch (e) {
    const fixed = sanitizeRssXml(xml);
    if (fixed !== xml) {
      return await parser.parseString(fixed);
    }
    throw e;
  }
}

export async function loadFeedFromSource(source: BlogSource) {
  const urls = [
    source.feedUrl,
    ...(source.alternateFeedUrls ?? []),
  ];
  const timeoutMs = source.fetchOptions?.timeoutMs ?? 6_000;
  const allowInsecureTls = source.fetchOptions?.allowInsecureTls;

  let last: unknown;
  for (const url of urls) {
    try {
      const text = await fetchFeedText(url, {
        homeUrl: source.homeUrl,
        allowInsecureTls,
        timeoutMs,
      });
      return await parseXmlString(text);
    } catch (e) {
      last = e;
    }
  }
  throw last instanceof Error
    ? last
    : new Error(String(last ?? "Unknown feed error"));
}
