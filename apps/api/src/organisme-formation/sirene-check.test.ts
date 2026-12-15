import { STATUT_DIFFUSION } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { fakeAdresse } from "../etablissement/adresse-etablissement.fake.js";
import type { FoundAdresseEtablissement } from "../etablissement/etablissement.types.js";
import {
  ORIGINE_ADRESSE,
  TYPE_CHANGEMENT,
  type StoredOrganismeFormation,
} from "./organisme-formation.types.js";
import { buildSireneCheck, selectOrganismesFormationToCheck } from "./sirene-check.js";

const CHECKED_AT = new Date("2026-11-30T05:00:00.000Z");

/** Dans la liste sans adresse, jamais demandé à Sirene. */
const NEVER_CHECKED: StoredOrganismeFormation = {
  id: "id-forma-lyon",
  numeroDeclarationActivite: "84691234569",
  siret: "91234567800011",
  adresse: null,
  origineAdresse: null,
  statutDiffusion: null,
  sireneCheckedAt: null,
  isRetire: false,
};

function checkedOn(id: string, day: string): StoredOrganismeFormation {
  return {
    ...NEVER_CHECKED,
    id,
    adresse: fakeAdresse({ voie: "12 RUE DE LA REPUBLIQUE", codePostal: "69002", commune: "LYON" }),
    origineAdresse: ORIGINE_ADRESSE.SIRENE,
    statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
    sireneCheckedAt: new Date(`2026-11-${day}T05:00:00.000Z`),
  };
}

const ids = (organismesFormation: StoredOrganismeFormation[]): string[] =>
  organismesFormation.map(({ id }) => id);

describe("selectOrganismesFormationToCheck", () => {
  it("prend tous les organismes jamais vérifiés, puis les plus anciennement vérifiés", () => {
    const stored = [
      checkedOn("id-recent", "29"),
      NEVER_CHECKED,
      checkedOn("id-ancien", "21"),
      { ...NEVER_CHECKED, id: "id-nouveau" },
      checkedOn("id-moyen", "25"),
    ];

    expect(ids(selectOrganismesFormationToCheck(stored, 2))).toEqual([
      "id-forma-lyon",
      "id-nouveau",
      "id-ancien",
      "id-moyen",
    ]);
  });

  it("laisse de côté un organisme dont la liste donne l'adresse, et un organisme retiré", () => {
    const stored = [
      { ...NEVER_CHECKED, id: "id-liste", origineAdresse: ORIGINE_ADRESSE.LISTE_PUBLIQUE },
      { ...NEVER_CHECKED, id: "id-retire", isRetire: true },
      { ...checkedOn("id-retire-verifie", "21"), isRetire: true },
    ];

    expect(selectOrganismesFormationToCheck(stored, 10)).toEqual([]);
  });
});

describe("buildSireneCheck", () => {
  const LYON: FoundAdresseEtablissement = {
    siret: NEVER_CHECKED.siret,
    adresse: fakeAdresse({ voie: "12 RUE DE LA REPUBLIQUE", codePostal: "69002", commune: "LYON" }),
    statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
  };

  it("donne à l'organisme l'adresse de son SIRET, sans noter ce premier renseignement", () => {
    expect(
      buildSireneCheck([NEVER_CHECKED], { adresses: [LYON], invalidSirets: [] }, CHECKED_AT),
    ).toEqual({
      checked: [
        {
          id: "id-forma-lyon",
          adresse: fakeAdresse({
            voie: "12 RUE DE LA REPUBLIQUE",
            codePostal: "69002",
            commune: "LYON",
          }),
          origineAdresse: ORIGINE_ADRESSE.SIRENE,
          statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
          sireneCheckedAt: CHECKED_AT,
        },
      ],
      changements: [],
      unknownSiretCount: 0,
      invalidSiretCount: 0,
    });
  });

  it("donne la même adresse à deux organismes qui partagent un SIRET", () => {
    const { checked } = buildSireneCheck(
      [NEVER_CHECKED, { ...NEVER_CHECKED, id: "id-jumeau" }],
      { adresses: [LYON], invalidSirets: [] },
      CHECKED_AT,
    );

    expect(checked.map(({ id, adresse }) => [id, adresse?.commune])).toEqual([
      ["id-forma-lyon", "LYON"],
      ["id-jumeau", "LYON"],
    ]);
  });

  it("ne note rien quand Sirene confirme ce que la base savait", () => {
    const { changements } = buildSireneCheck(
      [checkedOn("id-ancien", "21")],
      { adresses: [LYON], invalidSirets: [] },
      CHECKED_AT,
    );

    expect(changements).toEqual([]);
  });

  it("note l'adresse et le statut de diffusion qui changent", () => {
    const { checked, changements } = buildSireneCheck(
      [checkedOn("id-ancien", "21")],
      {
        adresses: [
          {
            ...LYON,
            adresse: fakeAdresse({ commune: "VILLEURBANNE" }),
            statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
          },
        ],
        invalidSirets: [],
      },
      CHECKED_AT,
    );

    expect(checked[0]).toMatchObject({
      adresse: expect.objectContaining({ voie: null, commune: "VILLEURBANNE" }),
      statutDiffusion: STATUT_DIFFUSION.PARTIELLE,
    });
    expect(changements).toEqual([
      {
        organismeFormationId: "id-ancien",
        typeChangement: TYPE_CHANGEMENT.ADRESSE,
        previousValue: "12 RUE DE LA REPUBLIQUE 69002 LYON",
        newValue: "VILLEURBANNE",
      },
      {
        organismeFormationId: "id-ancien",
        typeChangement: TYPE_CHANGEMENT.STATUT_DIFFUSION,
        previousValue: STATUT_DIFFUSION.DIFFUSIBLE,
        newValue: STATUT_DIFFUSION.PARTIELLE,
      },
    ]);
  });

  it("retire son adresse à un organisme dont Sirene ne connaît pas le SIRET, et le note", () => {
    const { checked, changements, unknownSiretCount } = buildSireneCheck(
      [checkedOn("id-ancien", "21")],
      { adresses: [], invalidSirets: [] },
      CHECKED_AT,
    );

    expect(checked).toEqual([
      {
        id: "id-ancien",
        adresse: null,
        origineAdresse: null,
        statutDiffusion: null,
        sireneCheckedAt: CHECKED_AT,
      },
    ]);
    expect(changements.map(({ typeChangement, newValue }) => [typeChangement, newValue])).toEqual([
      [TYPE_CHANGEMENT.ADRESSE, null],
      [TYPE_CHANGEMENT.STATUT_DIFFUSION, null],
    ]);
    expect(unknownSiretCount).toBe(1);
  });

  it("garde son adresse à un organisme dont Sirene rend l'établissement illisible, et avance sa date", () => {
    const known = checkedOn("id-ancien", "21");

    expect(
      buildSireneCheck([known], { adresses: [], invalidSirets: [known.siret] }, CHECKED_AT),
    ).toEqual({
      checked: [
        {
          id: "id-ancien",
          adresse: fakeAdresse({
            voie: "12 RUE DE LA REPUBLIQUE",
            codePostal: "69002",
            commune: "LYON",
          }),
          origineAdresse: ORIGINE_ADRESSE.SIRENE,
          statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
          sireneCheckedAt: CHECKED_AT,
        },
      ],
      changements: [],
      unknownSiretCount: 0,
      invalidSiretCount: 1,
    });
  });

  it("laisse à vérifier l'organisme illisible dont l'adresse attend encore Sirene, après un changement de SIRET", () => {
    const moved = { ...checkedOn("id-demenage", "21"), sireneCheckedAt: null };

    const { checked, changements } = buildSireneCheck(
      [moved],
      { adresses: [], invalidSirets: [moved.siret] },
      CHECKED_AT,
    );

    expect(checked).toEqual([
      {
        id: "id-demenage",
        adresse: fakeAdresse({
          voie: "12 RUE DE LA REPUBLIQUE",
          codePostal: "69002",
          commune: "LYON",
        }),
        origineAdresse: ORIGINE_ADRESSE.SIRENE,
        statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
        sireneCheckedAt: null,
      },
    ]);
    expect(changements).toEqual([]);
    expect(ids(selectOrganismesFormationToCheck([{ ...moved, ...checked[0] }], 0))).toEqual([
      "id-demenage",
    ]);
  });
});
