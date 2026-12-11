import { describe, expect, it } from "vitest";

import { joinParts } from "./join-parts.js";

describe("joinParts", () => {
  it("joint les parties par une espace", () => {
    expect(joinParts(["93", "AVENUE", "DE PARIS"])).toBe("93 AVENUE DE PARIS");
  });

  it("saute les parties vides ou absentes", () => {
    expect(joinParts([null, "", "LE BOURG"])).toBe("LE BOURG");
  });

  it("ne rend rien quand aucune partie n'est remplie", () => {
    expect(joinParts([null, ""])).toBeNull();
    expect(joinParts([])).toBeNull();
  });
});
