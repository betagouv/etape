import { describe, expect, it } from "vitest";

import { buildLibelleAdresse, formatVoie } from "./build-libelle-adresse.js";

const ADRESSE = {
  numeroVoie: "10",
  voie: "Rue Nationale",
  complement: null,
  codePostal: "75013",
  commune: "Paris",
  arrondissement: null,
};

describe("formatVoie", () => {
  it("met le numéro devant la voie, et la voie seule sans numéro", () => {
    expect(formatVoie(ADRESSE)).toBe("10 Rue Nationale");
    expect(formatVoie({ ...ADRESSE, numeroVoie: null })).toBe("Rue Nationale");
  });
});

describe("buildLibelleAdresse", () => {
  it("assemble le numéro, la voie, le code postal et la commune", () => {
    expect(buildLibelleAdresse(ADRESSE)).toBe("10 Rue Nationale 75013 Paris");
  });

  it("écrit l'arrondissement à la place de la commune", () => {
    expect(buildLibelleAdresse({ ...ADRESSE, arrondissement: "Paris 13e Arrondissement" })).toBe(
      "10 Rue Nationale 75013 Paris 13e Arrondissement",
    );
  });

  it("place le complément après la voie", () => {
    expect(
      buildLibelleAdresse({
        numeroVoie: "259",
        voie: "RUE SAINT-HONORE",
        complement: "SHFD",
        codePostal: "75001",
        commune: "PARIS",
        arrondissement: null,
      }),
    ).toBe("259 RUE SAINT-HONORE SHFD 75001 PARIS");
  });

  it("se passe du numéro et de la voie d'un lieu-dit", () => {
    expect(
      buildLibelleAdresse({
        numeroVoie: null,
        voie: null,
        complement: "9 LIEU-DIT LES MARTINS",
        codePostal: "86230",
        commune: "USSEAU",
        arrondissement: null,
      }),
    ).toBe("9 LIEU-DIT LES MARTINS 86230 USSEAU");
  });

  it("rend la commune seule d'un établissement en diffusion partielle", () => {
    expect(
      buildLibelleAdresse({
        numeroVoie: null,
        voie: null,
        complement: null,
        codePostal: null,
        commune: "AUJARGUES",
        arrondissement: null,
      }),
    ).toBe("AUJARGUES");
  });

  it("ajoute le pays d'une adresse à l'étranger", () => {
    expect(
      buildLibelleAdresse({
        numeroVoie: null,
        voie: "ZEIL 2",
        complement: null,
        codePostal: "60313",
        commune: "FRANKFURT AM MAIN",
        arrondissement: null,
        pays: "ALLEMAGNE",
      }),
    ).toBe("ZEIL 2 60313 FRANKFURT AM MAIN ALLEMAGNE");
  });

  it("se passe du code postal et de la commune que Sirene ne donne pas à l'étranger", () => {
    expect(
      buildLibelleAdresse({
        numeroVoie: "5",
        voie: "VIA RUBBIANI BOLOGNA",
        complement: null,
        codePostal: null,
        commune: null,
        arrondissement: null,
        pays: "ITALIE",
      }),
    ).toBe("5 VIA RUBBIANI BOLOGNA ITALIE");
  });
});
