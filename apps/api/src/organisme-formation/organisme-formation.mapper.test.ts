import { STATUT_DIFFUSION } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { fakeAdresse } from "../etablissement/adresse-etablissement.fake.js";
import { toSearchOrganismesFormationResponse } from "./organisme-formation.mapper.js";
import type { FoundOrganismeFormation } from "./organisme-formation.types.js";

const CONTROLE: FoundOrganismeFormation = {
  numeroDeclarationActivite: "11756782875",
  siret: "33506030700097",
  denomination: "01 CONTROLE",
  adresse: fakeAdresse({ voie: "4 ALLEE DU CARRE", codePostal: "92230", commune: "GENNEVILLIERS" }),
  statutDiffusion: null,
  isQualiopiActionFormation: true,
};

describe("toSearchOrganismesFormationResponse", () => {
  it("rend l'adresse à la forme commune et ne laisse sortir que les champs du contrat", () => {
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
          adresse: {
            libelle: "4 ALLEE DU CARRE 92230 GENNEVILLIERS",
            numeroVoie: null,
            voie: "4 ALLEE DU CARRE",
            complement: null,
            codePostal: "92230",
            commune: "GENNEVILLIERS",
            arrondissement: null,
            codeCommune: null,
            isEtranger: false,
            pays: null,
            codePays: null,
          },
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
          adresse: fakeAdresse({ commune: "CALUIRE-ET-CUIRE" }),
          statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
        },
        { ...CONTROLE, adresse: null },
      ],
    });

    expect(
      organismesFormation.map(({ adresse, statutDiffusion }) => [
        adresse?.libelle ?? null,
        statutDiffusion,
      ]),
    ).toEqual([
      ["CALUIRE-ET-CUIRE", STATUT_DIFFUSION.PARTIELLE],
      [null, null],
    ]);
  });
});
