import { describe, expect, it } from "vitest";

import { isSiretComplete } from "./validate-siret";

describe("isSiretComplete", () => {
  it("accepte 14 chiffres, groupés ou non", () => {
    expect(isSiretComplete("50393256800010")).toBe(true);
    expect(isSiretComplete("503 932 568 00010")).toBe(true);
  });

  it("refuse une saisie vide, trop courte ou trop longue", () => {
    expect(isSiretComplete("")).toBe(false);
    expect(isSiretComplete("503 932 568 0001")).toBe(false);
    expect(isSiretComplete("503932568000100")).toBe(false);
  });

  it("refuse autre chose que des chiffres", () => {
    expect(isSiretComplete("5039325680001A")).toBe(false);
  });
});
