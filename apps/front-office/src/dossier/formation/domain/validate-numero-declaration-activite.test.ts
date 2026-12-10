import { describe, expect, it } from "vitest";

import { isNumeroDeclarationActiviteComplete } from "./validate-numero-declaration-activite";

describe("isNumeroDeclarationActiviteComplete", () => {
  it("accepte 11 chiffres, avec ou sans espaces", () => {
    expect(isNumeroDeclarationActiviteComplete("11756782875")).toBe(true);
    expect(isNumeroDeclarationActiviteComplete("11 75 67828 75")).toBe(true);
  });

  it("refuse une saisie vide, trop courte ou trop longue", () => {
    expect(isNumeroDeclarationActiviteComplete("")).toBe(false);
    expect(isNumeroDeclarationActiviteComplete("1175678287")).toBe(false);
    expect(isNumeroDeclarationActiviteComplete("117567828750")).toBe(false);
  });

  it("accepte la lettre que portent certains numéros, en majuscule ou non", () => {
    expect(isNumeroDeclarationActiviteComplete("9313P010213")).toBe(true);
    expect(isNumeroDeclarationActiviteComplete("9313p010213")).toBe(true);
  });

  it("refuse un autre signe qu'un chiffre ou une lettre", () => {
    expect(isNumeroDeclarationActiviteComplete("9313-010213")).toBe(false);
  });
});
