export function getHealthState(
  statusCode: number | null,
  latencyMs: number | null,
  degradedMs: number
): "healthy" | "degraded" | "down" {
  if (!statusCode || statusCode >= 500) return "down";
  if (latencyMs && latencyMs > degradedMs) return "degraded";
  return "healthy";
}
