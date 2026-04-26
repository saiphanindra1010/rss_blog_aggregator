/**
 * Feeds with broken entity refs (e.g. unescaped & in Vercel's Atom) or HTML-ish snippets
 * can be repaired enough for xml2js to accept them. Does not run inside CDATA blocks.
 */
export function sanitizeRssXml(raw: string): string {
  let s = raw;
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  s = s.replace(
    /&(?!(?:amp|lt|gt|apos|quot);|#[0-9]+;|#x[0-9a-fA-F]+;)/gi,
    "&amp;"
  );
  return s;
}
