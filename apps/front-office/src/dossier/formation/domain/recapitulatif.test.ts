import { describe, expect, it } from "vitest";

import { computeRecapitulatif, hasResteACharge, type RecapitulatifValues } from "./recapitulatif";

const SANS_FINANCEMENT: RecapitulatifValues = {
  fraisPedagogiques: "6000",
  fraisInscription: "",
  financements: [],
};

describe("computeRecapitulatif", () => {
  it("additionne les frais, et laisse le tout à la charge du bénéficiaire sans financement", () => {
    expect(computeRecapitulatif({ ...SANS_FINANCEMENT, fraisInscription: "150" })).toEqual({
      coutTotalFormation: 6150,
      totalFinancements: 0,
      resteACharge: 6150,
    });
  });

  it("vaut 0 partout tant que rien de lisible n'est saisi", () => {
    const vide = { coutTotalFormation: 0, totalFinancements: 0, resteACharge: 0 };

    expect(computeRecapitulatif({ ...SANS_FINANCEMENT, fraisPedagogiques: "" })).toEqual(vide);
    expect(computeRecapitulatif({ ...SANS_FINANCEMENT, fraisPedagogiques: "6000,50" })).toEqual(
      vide,
    );
  });

  it("retire du reste à charge tous les financements validés", () => {
    expect(
      computeRecapitulatif({
        ...SANS_FINANCEMENT,
        financements: [{ montantDemande: "400" }, { montantDemande: "3 200" }],
      }),
    ).toEqual({ coutTotalFormation: 6000, totalFinancements: 3600, resteACharge: 2400 });
  });

  it("ne descend pas sous 0 € quand les financements dépassent le coût", () => {
    expect(
      computeRecapitulatif({ ...SANS_FINANCEMENT, financements: [{ montantDemande: "7000" }] }),
    ).toEqual({ coutTotalFormation: 6000, totalFinancements: 7000, resteACharge: 0 });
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
