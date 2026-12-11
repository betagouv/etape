import { HttpStatus } from "@nestjs/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RateLimitedCaller } from "./rate-limited-caller.js";

const MIN_INTERVAL_MS = 2_000;
const DEFAULT_RETRY_DELAY_MS = 60_000;

function tooManyRequests(retryAfter?: string): Response {
  return new Response(null, {
    status: HttpStatus.TOO_MANY_REQUESTS,
    headers: retryAfter === undefined ? {} : { "Retry-After": retryAfter },
  });
}

function createCaller(): RateLimitedCaller {
  return new RateLimitedCaller({
    minIntervalMs: MIN_INTERVAL_MS,
    defaultRetryDelayMs: DEFAULT_RETRY_DELAY_MS,
  });
}

describe("RateLimitedCaller", () => {
  const request = vi.fn<() => Promise<Response>>();

  beforeEach(() => {
    vi.useFakeTimers({ now: 0 });
  });

  afterEach(() => {
    vi.useRealTimers();
    request.mockReset();
  });

  it("lance le premier appel sans attendre et rend sa réponse", async () => {
    const response = Response.json({});
    request.mockResolvedValueOnce(response);

    await expect(createCaller().call(request)).resolves.toBe(response);
    expect(request).toHaveBeenCalledOnce();
  });

  it("espace deux appels de l'intervalle minimal", async () => {
    request.mockImplementation(async () => Response.json({}));
    const caller = createCaller();

    await caller.call(request);
    const second = caller.call(request);

    await vi.advanceTimersByTimeAsync(MIN_INTERVAL_MS - 1);
    expect(request).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await second;
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("espace aussi l'appel qui suit un appel en échec", async () => {
    request
      .mockRejectedValueOnce(new Error("délai dépassé"))
      .mockResolvedValueOnce(Response.json({}));
    const caller = createCaller();

    await expect(caller.call(request)).rejects.toThrow("délai dépassé");
    const second = caller.call(request);

    await vi.advanceTimersByTimeAsync(MIN_INTERVAL_MS - 1);
    expect(request).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await second;
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("reprend une 429 après le délai qu'elle annonce", async () => {
    const response = Response.json({});
    request.mockResolvedValueOnce(tooManyRequests("7")).mockResolvedValueOnce(response);

    const called = createCaller().call(request);

    await vi.advanceTimersByTimeAsync(6_999);
    expect(request).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await expect(called).resolves.toBe(response);
  });

  it("reprend après l'attente par défaut une 429 qui n'annonce aucun délai", async () => {
    request.mockResolvedValueOnce(tooManyRequests()).mockResolvedValueOnce(Response.json({}));

    const called = createCaller().call(request);

    await vi.advanceTimersByTimeAsync(DEFAULT_RETRY_DELAY_MS - 1);
    expect(request).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await called;
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("n'attend jamais moins que l'intervalle minimal avant de reprendre", async () => {
    request.mockResolvedValueOnce(tooManyRequests("1")).mockResolvedValueOnce(Response.json({}));

    const called = createCaller().call(request);

    await vi.advanceTimersByTimeAsync(MIN_INTERVAL_MS - 1);
    expect(request).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1);
    await called;
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("rend la seconde 429 sans reprendre encore", async () => {
    const second = tooManyRequests();
    request.mockResolvedValueOnce(tooManyRequests()).mockResolvedValueOnce(second);

    const called = createCaller().call(request);
    await vi.advanceTimersByTimeAsync(DEFAULT_RETRY_DELAY_MS);

    await expect(called).resolves.toBe(second);
    expect(request).toHaveBeenCalledTimes(2);
  });
});
