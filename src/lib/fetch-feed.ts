import http from "http";
import https from "https";
import { URL } from "url";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export type FeedFetchInput = {
  homeUrl: string;
  allowInsecureTls?: boolean;
  timeoutMs?: number;
};

function refererFor(homeUrl: string) {
  try {
    return new URL(homeUrl).origin + "/";
  } catch {
    return "https://www.google.com/";
  }
}

function buildHeaders(homeUrl: string): Record<string, string> {
  return {
    "User-Agent": BROWSER_UA,
    Accept:
      "application/rss+xml, application/atom+xml, application/xml, text/xml, */*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Cache-Control": "no-cache",
    Referer: refererFor(homeUrl),
  };
}

function isCertError(e: unknown): boolean {
  const m = e instanceof Error ? e.message : String(e);
  return /certificate|UNABLE_TO_VERIFY|SSL|self.signed|cert|TLS|HOSTNAME/i.test(
    m
  );
}

function validateFeedBody(body: string) {
  if (!body || body.length < 20) {
    throw new Error("Empty or tiny response (not a valid feed).");
  }
  const t = body.trimStart();
  const low = t.slice(0, 32).toLowerCase();
  if (low.startsWith("<!doctype html") || low.startsWith("<html")) {
    throw new Error("Response is HTML, not an RSS/Atom document.");
  }
}

type NodeOpts = { homeUrl: string; allowInsecureTls: boolean; timeoutMs: number };

function nodeGetWithRedirects(startUrl: string, o: NodeOpts): Promise<string> {
  return new Promise((resolve, reject) => {
    const follow = (urlStr: string, depth: number) => {
      if (depth > 8) {
        reject(new Error("Too many redirects"));
        return;
      }
      const u = new URL(urlStr);
      const isHttps = u.protocol === "https:";
      const lib = isHttps ? https : http;
      const requestOpts: https.RequestOptions = {
        hostname: u.hostname,
        port: u.port || (isHttps ? 443 : 80),
        path: u.pathname + u.search,
        method: "GET",
        headers: buildHeaders(o.homeUrl),
        timeout: o.timeoutMs,
      };
      if (isHttps && o.allowInsecureTls) {
        requestOpts.agent = new https.Agent({ rejectUnauthorized: false });
      }
      const req = lib.request(requestOpts, (res) => {
        const code = res.statusCode ?? 0;
        if (code >= 300 && code < 400 && res.headers.location) {
          const next = new URL(String(res.headers.location), urlStr).href;
          res.resume();
          follow(next, depth + 1);
          return;
        }
        const chunks: Buffer[] = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => {
          if (code < 200 || code >= 300) {
            reject(new Error(`Status code ${code}`));
            return;
          }
          const body = Buffer.concat(chunks).toString("utf8");
          try {
            validateFeedBody(body);
            resolve(body);
          } catch (err) {
            reject(err);
          }
        });
      });
      req.on("error", reject);
      req.on("timeout", () => {
        req.destroy();
        reject(new Error(`Request timed out after ${o.timeoutMs}ms`));
      });
      req.end();
    };
    follow(startUrl, 0);
  });
}

export async function fetchFeedText(
  url: string,
  input: FeedFetchInput
): Promise<string> {
  const timeoutMs = input.timeoutMs ?? 6_000;
  const { homeUrl, allowInsecureTls } = input;
  if (allowInsecureTls) {
    return nodeGetWithRedirects(url, {
      homeUrl,
      allowInsecureTls: true,
      timeoutMs,
    });
  }

  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: buildHeaders(homeUrl),
      signal: ac.signal,
      redirect: "follow",
    });
    if (!res.ok) throw new Error(`Status code ${res.status}`);
    const body = await res.text();
    validateFeedBody(body);
    return body;
  } catch {
    /* try Node implementation (Cloudflare, TLS quirks) */
  } finally {
    clearTimeout(t);
  }

  try {
    return await nodeGetWithRedirects(url, {
      homeUrl,
      allowInsecureTls: false,
      timeoutMs,
    });
  } catch (e) {
    if (isCertError(e)) {
      return nodeGetWithRedirects(url, {
        homeUrl,
        allowInsecureTls: true,
        timeoutMs,
      });
    }
    throw e;
  }
}
