import { describe, expect, it } from "vitest";

import { formatAdresse } from "./format-adresse.js";

describe("formatAdresse", () => {
  it("met la voie, le code postal et la commune bout à bout", () => {
    expect(
      formatAdresse({ adresse: "4 ALLEE DU CARRE", codePostal: "92230", commune: "GENNEVILLIERS" }),
    ).toBe("4 ALLEE DU CARRE 92230 GENNEVILLIERS");
  });

  it("rend la commune seule quand le reste n'est pas diffusé", () => {
    expect(formatAdresse({ adresse: null, codePostal: null, commune: "CALUIRE-ET-CUIRE" })).toBe(
      "CALUIRE-ET-CUIRE",
    );
  });

  it("ne rend rien sans aucune partie", () => {
    expect(formatAdresse({ adresse: null, codePostal: null, commune: null })).toBeNull();
  });
});
