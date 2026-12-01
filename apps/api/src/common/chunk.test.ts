import { describe, expect, it } from "vitest";

import { chunk } from "./chunk.js";

describe("chunk", () => {
  it("découpe en paquets de la taille demandée, le dernier plus court", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it("ne rend aucun paquet pour une liste vide", () => {
    expect(chunk([], 2)).toEqual([]);
  });
});
