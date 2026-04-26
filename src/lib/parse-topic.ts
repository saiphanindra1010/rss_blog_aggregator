import type { TopicId } from "@/types/aggregator";

const SET = new Set<TopicId>([
  "ai-ml",
  "distributed-systems",
  "data",
  "platform-devops",
  "security",
  "client-product",
  "general",
]);

export function parseTopicParam(
  raw: string | string[] | null | undefined
): TopicId | undefined {
  const v = Array.isArray(raw) ? raw[0] : raw ?? undefined;
  if (!v || !SET.has(v as TopicId)) return undefined;
  return v as TopicId;
}
