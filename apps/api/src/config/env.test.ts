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
};

const s3Env = {
  S3_ENDPOINT: "https://storage.example.org",
  S3_REGION: "fr-paris",
  S3_BUCKET: "etape-dev",
  S3_ACCESS_KEY_ID: "identifiant",
  S3_SECRET_ACCESS_KEY: "secret",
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

  it("démarre sans stockage S3, et en lit les valeurs par défaut", () => {
    const env = validateEnv({ ...validEnv, S3_ENDPOINT: "", S3_FORCE_PATH_STYLE: "" });

    expect(env.S3_ENDPOINT).toBeUndefined();
    expect(env.S3_FORCE_PATH_STYLE).toBe(true);
    expect(env.S3_SIGNED_URL_TTL_SECONDS).toBe(300);
  });

  it("accepte un stockage S3 complet", () => {
    const env = validateEnv({
      ...validEnv,
      ...s3Env,
      S3_FORCE_PATH_STYLE: "false",
      S3_SIGNED_URL_TTL_SECONDS: "600",
    });

    expect(env.S3_BUCKET).toBe("etape-dev");
    expect(env.S3_FORCE_PATH_STYLE).toBe(false);
    expect(env.S3_SIGNED_URL_TTL_SECONDS).toBe(600);
  });

  it("refuse un stockage S3 à moitié renseigné", () => {
    expect(() => validateEnv({ ...validEnv, ...s3Env, S3_SECRET_ACCESS_KEY: "" })).toThrow(
      /S3_SECRET_ACCESS_KEY : absente alors que d'autres variables S3_ sont renseignées/,
    );
  });

  it("refuse un lien signé de plus de sept jours", () => {
    expect(() =>
      validateEnv({ ...validEnv, ...s3Env, S3_SIGNED_URL_TTL_SECONDS: "604801" }),
    ).toThrow(/S3_SIGNED_URL_TTL_SECONDS/);
  });
});
