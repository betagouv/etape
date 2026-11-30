import { describe, expect, it } from "vitest";

import { parseRetryAfterMs } from "./retry-after.js";

describe("parseRetryAfterMs", () => {
  it("lit un délai en secondes", () => {
    expect(parseRetryAfterMs("7")).toBe(7_000);
  });

  it.each([null, "", "bientôt", "-3"])("rend 0 pour « %s »", (retryAfter) => {
    expect(parseRetryAfterMs(retryAfter)).toBe(0);
  });
});
