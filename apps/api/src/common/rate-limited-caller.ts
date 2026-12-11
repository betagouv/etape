import { HttpStatus } from "@nestjs/common";

import { parseRetryAfterMs } from "./retry-after.js";
import { wait } from "./wait.js";

interface RateLimit {
  /** Délai entre la fin d'un appel et le début du suivant. */
  minIntervalMs: number;
  /** Attente après une 429 qui n'annonce aucun délai. */
  defaultRetryDelayMs: number;
}

/**
 * Appels en série à une API à quota : deux appels s'espacent de `minIntervalMs`, et une 429 est
 * retentée une fois, après le délai qu'elle annonce.
 */
export class RateLimitedCaller {
  private nextCallAt = 0;

  constructor(private readonly rateLimit: RateLimit) {}

  /** La réponse de `request`, ou celle de sa reprise après une 429 : une seconde 429 est rendue telle quelle. */
  async call(request: () => Promise<Response>): Promise<Response> {
    const response = await this.callSpaced(request);
    if (response.status !== HttpStatus.TOO_MANY_REQUESTS) return response;

    const retryAfterMs = parseRetryAfterMs(response.headers.get("Retry-After"));
    const delay = retryAfterMs > 0 ? retryAfterMs : this.rateLimit.defaultRetryDelayMs;
    this.nextCallAt = Math.max(this.nextCallAt, Date.now() + delay);
    return this.callSpaced(request);
  }

  private async callSpaced(request: () => Promise<Response>): Promise<Response> {
    const delay = this.nextCallAt - Date.now();
    if (delay > 0) await wait(delay);

    try {
      return await request();
    } finally {
      this.nextCallAt = Date.now() + this.rateLimit.minIntervalMs;
    }
  }
}
