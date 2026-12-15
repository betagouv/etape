import { STATUT_DIFFUSION, type AdresseEtablissement } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { formatAdresseOrganismeFormation } from "./adresse-organisme-formation";

const PARIS: AdresseEtablissement = {
  libelle: "12 RUE DE LA PAIX 75002 PARIS",
  numeroVoie: "12",
  voie: "RUE DE LA PAIX",
  complement: null,
  codePostal: "75002",
  commune: "PARIS",
  arrondissement: null,
  codeCommune: "75102",
  isEtranger: false,
  pays: null,
  codePays: null,
};

const LYON: AdresseEtablissement = {
  ...PARIS,
  libelle: "LYON",
  numeroVoie: null,
  voie: null,
  codePostal: null,
  commune: "LYON",
  codeCommune: "69123",
};

describe("formatAdresseOrganismeFormation", () => {
  it("rend le libellé tel quel quand l'adresse est diffusée ou vient de la liste", () => {
    expect(
      formatAdresseOrganismeFormation({
        adresse: PARIS,
        statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
      }),
    ).toBe("12 RUE DE LA PAIX 75002 PARIS");
    expect(formatAdresseOrganismeFormation({ adresse: PARIS, statutDiffusion: null })).toBe(
      "12 RUE DE LA PAIX 75002 PARIS",
    );
  });

  it("signale qu'il ne s'agit que de la commune en diffusion partielle", () => {
    expect(
      formatAdresseOrganismeFormation({
        adresse: LYON,
        statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
      }),
    ).toBe("LYON (commune seule, adresse non diffusée)");
  });

  it("ne rend rien sans adresse", () => {
    expect(
      formatAdresseOrganismeFormation({
        adresse: null,
        statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
      }),
    ).toBeNull();
  });
});
