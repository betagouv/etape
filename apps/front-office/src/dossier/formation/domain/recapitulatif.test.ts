import { describe, expect, it } from "vitest";

import { computeRecapitulatif, hasResteACharge } from "./recapitulatif";

describe("computeRecapitulatif", () => {
  it("additionne les frais, et laisse le tout à la charge du bénéficiaire sans financement", () => {
    expect(computeRecapitulatif({ fraisPedagogiques: "6000", fraisInscription: "150" })).toEqual({
      coutTotalFormation: 6150,
      totalFinancements: 0,
      resteACharge: 6150,
    });
  });

  it("vaut 0 partout tant que rien de lisible n'est saisi", () => {
    const vide = { coutTotalFormation: 0, totalFinancements: 0, resteACharge: 0 };

    expect(computeRecapitulatif({ fraisPedagogiques: "", fraisInscription: "" })).toEqual(vide);
    expect(computeRecapitulatif({ fraisPedagogiques: "6000,50", fraisInscription: "" })).toEqual(
      vide,
    );
  });
});

describe("hasResteACharge", () => {
  it("est vrai dès 1 € à la charge du bénéficiaire, faux à 0 €", () => {
    expect(
      hasResteACharge({ coutTotalFormation: 6000, totalFinancements: 5999, resteACharge: 1 }),
    ).toBe(true);
    expect(
      hasResteACharge({ coutTotalFormation: 6000, totalFinancements: 7000, resteACharge: 0 }),
    ).toBe(false);
  });
});
