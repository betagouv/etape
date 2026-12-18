import { describe, expect, it } from "vitest";

import {
  computeCoutTotalFormation,
  computeResteACharge,
  computeTotalFinancements,
  formatMontant,
  isMontantTooLarge,
  isMontantUnreadable,
  parseMontant,
} from "./montant";

describe("parseMontant", () => {
  it("lit un nombre entier d'euros, espaces comprises", () => {
    expect(parseMontant("6000")).toBe(6000);
    expect(parseMontant(" 400 ")).toBe(400);
    expect(parseMontant("6 000")).toBe(6000);
    expect(parseMontant("6\u00a0000")).toBe(6000);
    expect(parseMontant("0")).toBe(0);
  });

  it("refuse les centimes, le symbole et ce qui n'est pas un nombre", () => {
    expect(parseMontant("")).toBeUndefined();
    expect(parseMontant("   ")).toBeUndefined();
    expect(parseMontant("6000,50")).toBeUndefined();
    expect(parseMontant("6000.50")).toBeUndefined();
    expect(parseMontant("6000 €")).toBeUndefined();
    expect(parseMontant("-400")).toBeUndefined();
    expect(parseMontant("six mille")).toBeUndefined();
  });
});

describe("isMontantTooLarge", () => {
  it("accepte jusqu'à 7 chiffres, zéros de tête non comptés", () => {
    expect(isMontantTooLarge("9999999")).toBe(false);
    expect(isMontantTooLarge("0000000000000006000")).toBe(false);
    expect(parseMontant("9 999 999")).toBe(9_999_999);
  });

  it("refuse au-delà, quelle que soit la longueur", () => {
    expect(isMontantTooLarge("10000000")).toBe(true);
    expect(isMontantTooLarge("9".repeat(400))).toBe(true);
    expect(parseMontant("10000000")).toBeUndefined();
    expect(parseMontant("9".repeat(400))).toBeUndefined();
  });

  it("ne dit rien d'une saisie qui n'est pas un nombre entier", () => {
    expect(isMontantTooLarge("")).toBe(false);
    expect(isMontantTooLarge("6000,50")).toBe(false);
  });
});

describe("isMontantUnreadable", () => {
  it("est vrai pour une saisie qui n'est pas un montant, faux pour un champ vide", () => {
    expect(isMontantUnreadable("6000,50")).toBe(true);
    expect(isMontantUnreadable("6000 €")).toBe(true);
    expect(isMontantUnreadable("9".repeat(400))).toBe(true);
    expect(isMontantUnreadable("")).toBe(false);
    expect(isMontantUnreadable("  ")).toBe(false);
    expect(isMontantUnreadable("6 000")).toBe(false);
    expect(isMontantUnreadable("0")).toBe(false);
  });
});

describe("formatMontant", () => {
  it("écrit le montant sans séparateur de milliers, tenu à son symbole par une espace insécable", () => {
    expect(formatMontant(6000)).toBe("6000\u00a0€");
    expect(formatMontant(0)).toBe("0\u00a0€");
  });
});

describe("computeCoutTotalFormation", () => {
  it("ajoute les frais d'inscription aux frais pédagogiques", () => {
    expect(computeCoutTotalFormation("6000", "150")).toBe(6150);
  });

  it("compte pour 0 des frais d'inscription laissés vides, et un montant illisible", () => {
    expect(computeCoutTotalFormation("6000", "")).toBe(6000);
    expect(computeCoutTotalFormation("", "")).toBe(0);
    expect(computeCoutTotalFormation("6000,50", "150")).toBe(150);
  });
});

describe("computeTotalFinancements", () => {
  it("additionne tous les montants demandés", () => {
    expect(computeTotalFinancements(["400", "3 200"])).toBe(3600);
    expect(computeTotalFinancements([])).toBe(0);
  });
});

describe("computeResteACharge", () => {
  it("retire les financements du coût total", () => {
    expect(computeResteACharge(6000, 3600)).toBe(2400);
    expect(computeResteACharge(6000, 6000)).toBe(0);
  });

  it("ne descend pas sous 0 quand les financements dépassent le coût", () => {
    expect(computeResteACharge(6000, 7000)).toBe(0);
  });
});
