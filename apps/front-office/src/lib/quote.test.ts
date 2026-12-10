import { describe, expect, it } from "vitest";

import { quote } from "./quote";

describe("quote", () => {
  it("met le texte entre guillemets français tenus par des espaces insécables", () => {
    expect(quote("Mes documents")).toBe("«\u00a0Mes documents\u00a0»");
  });
});
