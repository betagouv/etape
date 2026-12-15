import { describe, expect, it } from "vitest";

import { formatQualiopi } from "./qualiopi";

describe("formatQualiopi", () => {
  it("rend la mention d'un organisme certifié pour ses actions de formation", () => {
    expect(formatQualiopi({ isQualiopiActionFormation: true })).toBe(
      "Certifié pour les actions de formation",
    );
  });

  it("ne rend rien pour un organisme qui ne l'est pas", () => {
    expect(formatQualiopi({ isQualiopiActionFormation: false })).toBeNull();
  });
});
