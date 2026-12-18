import { describe, expect, it } from "vitest";

import { CreateDossierBodySchema, TYPE_PROJET } from "./dossier.schemas.js";

const typeProjet = TYPE_PROJET.FORMATION;

describe("CreateDossierBodySchema", () => {
  it("accepte un dossier sans e-mail de conseiller", () => {
    expect(CreateDossierBodySchema.parse({ typeProjet })).toEqual({ typeProjet });
  });

  it("retire les espaces autour de l'e-mail", () => {
    expect(
      CreateDossierBodySchema.parse({ typeProjet, emailConseiller: " m.dupont@cep-exemple.fr " }),
    ).toEqual({ typeProjet, emailConseiller: "m.dupont@cep-exemple.fr" });
  });

  it.each(["", "m.dupont@", "m.dupont", `${"a".repeat(250)}@cep.fr`])(
    "refuse l'e-mail « %s »",
    (emailConseiller) => {
      expect(CreateDossierBodySchema.safeParse({ typeProjet, emailConseiller }).success).toBe(
        false,
      );
    },
  );

  it("refuse un type de projet inconnu", () => {
    expect(CreateDossierBodySchema.safeParse({ typeProjet: "VAE" }).success).toBe(false);
  });

  it("écarte un statut glissé dans le corps", () => {
    expect(CreateDossierBodySchema.parse({ typeProjet, statut: "ACCEPTE" })).toEqual({
      typeProjet,
    });
  });
});
