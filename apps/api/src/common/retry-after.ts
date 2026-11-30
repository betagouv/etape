const MS_PER_SECOND = 1_000;

/** `Retry-After` en secondes ; `0` s'il est absent ou illisible. */
export function parseRetryAfterMs(retryAfter: string | null): number {
  const seconds = Number(retryAfter);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * MS_PER_SECOND : 0;
}
