import type { TopicId } from "@/types/aggregator";

/** Concept filters (not company tiers). Order = nav order. */
export const TOPIC_ORDER: { id: TopicId; label: string; description: string }[] = [
  {
    id: "ai-ml",
    label: "AI & ML",
    description: "LLMs, training, inference, embeddings, classical ML",
  },
  {
    id: "distributed-systems",
    label: "Distributed systems",
    description: "Consensus, replication, messaging, microservices at scale",
  },
  {
    id: "data",
    label: "Data",
    description: "Databases, warehouses, streaming, analytics, ETL",
  },
  {
    id: "platform-devops",
    label: "Infra & DevOps",
    description: "Kubernetes, CI/CD, SRE, observability, cloud platforms",
  },
  {
    id: "security",
    label: "Security",
    description: "Auth, crypto, vulnerabilities, AppSec, compliance",
  },
  {
    id: "client-product",
    label: "Web & product",
    description: "Frontend, mobile, APIs, UX engineering",
  },
  {
    id: "general",
    label: "Other",
    description: "Everything else or weak match",
  },
];

const LABEL: Record<TopicId, string> = Object.fromEntries(
  TOPIC_ORDER.map((t) => [t.id, t.label])
) as Record<TopicId, string>;

export function getTopicLabel(id: TopicId): string {
  return LABEL[id] ?? id;
}
