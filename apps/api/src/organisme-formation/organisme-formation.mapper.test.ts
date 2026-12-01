import { describe, expect, it } from "vitest";

import { STATUT_DIFFUSION } from "../etablissement/etablissement.types.js";
import { toSearchOrganismesFormationResponse } from "./organisme-formation.mapper.js";
import type { FoundOrganismeFormation } from "./organisme-formation.types.js";

const CONTROLE: FoundOrganismeFormation = {
  numeroDeclarationActivite: "11756782875",
  siret: "33506030700097",
  denomination: "01 CONTROLE",
  adresse: "4 ALLEE DU CARRE",
  codePostal: "92230",
  commune: "GENNEVILLIERS",
  statutDiffusion: null,
  isQualiopiActionFormation: true,
};

describe("toSearchOrganismesFormationResponse", () => {
  it("met l'adresse en une ligne et ne laisse sortir que les champs du contrat", () => {
    const withExtraField = { ...CONTROLE, isRetire: false };

    expect(
      toSearchOrganismesFormationResponse({
        organismeFormationCount: 3,
        organismesFormation: [withExtraField],
      }),
    ).toEqual({
      organismeFormationCount: 3,
      organismesFormation: [
        {
          numeroDeclarationActivite: "11756782875",
          siret: "33506030700097",
          denomination: "01 CONTROLE",
          adresse: "4 ALLEE DU CARRE 92230 GENNEVILLIERS",
          statutDiffusion: null,
          isQualiopiActionFormation: true,
        },
      ],
    });
  });

  it("ne rend que la commune d'un organisme en diffusion partielle, et rien sans adresse", () => {
    const { organismesFormation } = toSearchOrganismesFormationResponse({
      organismeFormationCount: 2,
      organismesFormation: [
        {
          ...CONTROLE,
          adresse: null,
          codePostal: null,
          commune: "CALUIRE-ET-CUIRE",
          statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
        },
        { ...CONTROLE, adresse: null, codePostal: null, commune: null },
      ],
    });

    expect(
      organismesFormation.map(({ adresse, statutDiffusion }) => [adresse, statutDiffusion]),
    ).toEqual([
      ["CALUIRE-ET-CUIRE", STATUT_DIFFUSION.PARTIELLE],
      [null, null],
    ]);
  });
});
