import { describe, expect, it } from "vitest";

import { validateEnv } from "./env.js";

const validEnv = {
  FRONT_OFFICE_BASE_URL: "http://localhost:5173",
  FRONT_OFFICE_API_BASE_URL: "http://localhost:5173/api",
  FRONT_OFFICE_KEYCLOAK_CLIENT_SECRET: "secret-fo",
  BACK_OFFICE_BASE_URL: "http://localhost:5174",
  BACK_OFFICE_API_BASE_URL: "http://localhost:5174/api",
  BACK_OFFICE_KEYCLOAK_CLIENT_SECRET: "secret-bo",
  KEYCLOAK_URL: "http://localhost:8080",
  KEYCLOAK_CLIENT_ID: "etape-api",
  COOKIE_ENCRYPTION_KEY: Buffer.alloc(32).toString("base64"),
  DATABASE_URL: "postgresql://etape:etape@localhost:5432/etape",
  INSEE_API_KEY: "cle-insee",
  API_SIRENE_URL: "https://api.insee.fr/api-sirene/3.11",
  FRANCE_TRAVAIL_IO_ID: "identifiant-france-travail",
  FRANCE_TRAVAIL_IO_API_KEY: "cle-france-travail",
  FRANCE_TRAVAIL_TOKEN_URL:
    "https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire",
  API_ROME_METIERS_URL: "https://api.francetravail.io/partenaire/rome-metiers/v1",
  FRANCE_COMPETENCES_RESOURCES_URL:
    "https://www.data.gouv.fr/api/2/datasets/5eebbc067a14b6fecc9c9976/resources",
  LISTE_ORGANISMES_FORMATION_URL:
    "https://www.monactiviteformation.emploi.gouv.fr/mon-activite-formation/public/listePubliqueOF?format=csv",
};

describe("validateEnv", () => {
  it("accepte une configuration complète", () => {
    expect(validateEnv(validEnv).BACK_OFFICE_BASE_URL).toBe("http://localhost:5174");
  });

  it("refuse deux fronts sur le même hôte", () => {
    expect(() =>
      validateEnv({
        ...validEnv,
        BACK_OFFICE_BASE_URL: "http://localhost:5173",
        BACK_OFFICE_API_BASE_URL: "http://localhost:5173/api",
      }),
    ).toThrow(/BACK_OFFICE_BASE_URL : même hôte/);
  });

  it.each(["http://localhost:5173/", "http://localhost:5173/app", "http://localhost:5173?x=1"])(
    "refuse une URL de front qui n'est pas une origine seule : %s",
    (frontOfficeBaseUrl) => {
      expect(() => validateEnv({ ...validEnv, FRONT_OFFICE_BASE_URL: frontOfficeBaseUrl })).toThrow(
        /FRONT_OFFICE_BASE_URL : origine seule attendue/,
      );
    },
  );

  it("refuse une API servie hors de l'origine de son front", () => {
    expect(() =>
      validateEnv({ ...validEnv, FRONT_OFFICE_API_BASE_URL: "http://localhost:3002/api" }),
    ).toThrow(/FRONT_OFFICE_API_BASE_URL : origine différente/);
  });
});
