/** Concept/topic bucket for each article (rule-based; see classify-topics.ts). */
export type TopicId =
  | "ai-ml"
  | "distributed-systems"
  | "data"
  | "platform-devops"
  | "security"
  | "client-product"
  | "general";

export type BlogSource = {
  id: string;
  name: string;
  homeUrl: string;
  feedUrl: string;
  /** Tried in order if the previous URL fails (403, 404, TLS, or parse). */
  alternateFeedUrls?: string[];
  fetchOptions?: {
    allowInsecureTls?: boolean;
    timeoutMs?: number;
  };
};

export type FeedError = {
  sourceId: string;
  sourceName: string;
  message: string;
};

export type AggregatedItem = {
  id: string;
  title: string;
  link: string;
  publishedAt: string | null;
  summary: string;
  sourceId: string;
  sourceName: string;
  /** Ordered by relevance; used for filters and badges. */
  topicIds: TopicId[];
};
