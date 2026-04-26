import type { TopicId } from "@/types/aggregator";

/**
 * Rule-based topic tagging from title + summary. No ML: predictable, fast, runs offline.
 * Tune patterns in this file; swap for an API classifier later if you need nuance.
 */
type NonGeneralTopic = Exclude<TopicId, "general">;

type Rule = { id: NonGeneralTopic; patterns: RegExp[] };

const RULES: Rule[] = [
  {
    id: "ai-ml",
    patterns: [
      /\b(llm|gpt|openai|anthropic|claude|gemini|llama|mistral|generative ai|gen[- ]?ai|machine learning|deep learning|neural (net|network)|embeddings?|inference|transformer|pytorch|tensorflow|jax|mlx)\b/i,
      /\b(rag\b|retrieval[- ]augmented|vector (db|database|store|search)|fine[- ]?tun|lora|peft|diffusion|diffusion model)\b/i,
      /\b(slms?|mlops|model (serving|training|garden))\b/i,
    ],
  },
  {
    id: "distributed-systems",
    patterns: [
      /\b(distributed|consensus|replication|raft|paxos|quorum|crdt|event[- ]?sourcing|saga( pattern)?|microservice|soa)\b/i,
      /\b(kafka|pulsar|nats|message queue|event[- ]?stream|partition|shard(ing)?|multi[- ]region|active[- ]active)\b/i,
      /\b(load balanc|consistent hash|gossip|byzantine|vector clock|lamport)\b/i,
      /\b(grpc|thrift|rpc|service mesh|istio|linkerd)\b/i,
    ],
  },
  {
    id: "data",
    patterns: [
      /\b(postgres|postgresql|mysql|mongo(db)?|redis|cassandra|dynamodb|elasticsearch|clickhouse|snowflake|bigquery|databricks|iceberg|delta lake|hudi)\b/i,
      /\b(warehouse|data lake|etl|elt|olap|oltp|sql|nosql|index(ing)?|query optim|transaction(s)?|acid)\b/i,
      /\b(spark|flink|beam|batch|stream(ing)?|data pipeline|cdc\b|debezium)\b/i,
    ],
  },
  {
    id: "platform-devops",
    patterns: [
      /\b(kubernetes|k8s|docker|container(ization)?|helm|terraform|ansible|pulumi|ec2|lambda|serverless|cloudformation)\b/i,
      /\b(ci\/?cd|github actions|jenkins|deploy(ment|ing)?|release engineering|sre\b|slo|sla|error budget)\b/i,
      /\b(observability|prometheus|grafana|datadog|open[- ]?telemetry|tracing|spans?|canary|blue[- ]?green)\b/i,
    ],
  },
  {
    id: "security",
    patterns: [
      /\b(security|vulnerabilit|cve[- ]?\d|exploit|xss|csrf|ssrf|sqli|ransomware|malware|sandbox(ing)?)\b/i,
      /\b(oauth|oidc|jwt|mfa\b|2fa|zero trust|tls\b|mtls|encryption|post-?quantum|crypto(graphy)?|appsec|sbom)\b/i,
    ],
  },
  {
    id: "client-product",
    patterns: [
      /\b(react|vue|angular|svelte|next\.js|nextjs|webpack|vite|css|frontend|back[- ]?end for frontend|bffb)\b/i,
      /\b(ios|android|swift(ui)?|kotlin|mobile app|react native|flutter|browser|dom\b|a11y|accessibility|design system|ux engineering)\b/i,
    ],
  },
];

export function classifyTopics(title: string, summary: string): TopicId[] {
  const text = `${title} ${summary}`.toLowerCase();
  const scores = new Map<NonGeneralTopic, number>();

  for (const { id, patterns } of RULES) {
    let s = 0;
    for (const p of patterns) {
      p.lastIndex = 0;
      if (p.test(text)) s += 1;
    }
    if (s > 0) scores.set(id, s);
  }

  if (scores.size === 0) return ["general"];

  const max = Math.max(...scores.values());
  const threshold = Math.max(1, max * 0.35);
  const picked = [...scores.entries()]
    .filter(([, v]) => v >= threshold)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id]) => id as TopicId);

  return picked.length > 0 ? picked : ["general"];
}
