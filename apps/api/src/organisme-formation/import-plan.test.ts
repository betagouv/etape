import { STATUT_DIFFUSION } from "@etape/api-contract";
import { describe, expect, it } from "vitest";

import { fakeAdresse } from "../etablissement/adresse-etablissement.fake.js";
import { buildImportPlan } from "./import-plan.js";
import {
  ORIGINE_ADRESSE,
  TYPE_CHANGEMENT,
  type ImportedOrganismeFormation,
  type StoredOrganismeFormation,
} from "./organisme-formation.types.js";

const SIRENE_CHECKED_AT = new Date("2026-11-29T05:00:00.000Z");

/** Dans la liste avec son adresse. */
const CONTROLE: ImportedOrganismeFormation = {
  numeroDeclarationActivite: "11756782875",
  previousNumerosDeclarationActivite: [],
  denomination: "01 CONTROLE",
  siret: "33506030700097",
  adresse: fakeAdresse({ voie: "4 ALLEE DU CARRE", codePostal: "92230", commune: "GENNEVILLIERS" }),
  codeRegion: "11",
  isQualiopiActionFormation: true,
  isQualiopiBilanCompetences: false,
  isQualiopiVae: false,
  isQualiopiApprentissage: false,
};

/** Dans la liste sans adresse. */
const FORMA_LYON: ImportedOrganismeFormation = {
  ...CONTROLE,
  numeroDeclarationActivite: "84691234569",
  denomination: "FORMA LYON",
  siret: "91234567800011",
  adresse: null,
  codeRegion: "84",
};

const STORED_CONTROLE: StoredOrganismeFormation = {
  id: "id-controle",
  numeroDeclarationActivite: CONTROLE.numeroDeclarationActivite,
  siret: CONTROLE.siret,
  adresse: CONTROLE.adresse,
  origineAdresse: ORIGINE_ADRESSE.LISTE_PUBLIQUE,
  statutDiffusion: null,
  sireneCheckedAt: null,
  isRetire: false,
};

/** Son adresse vient de Sirene. */
const STORED_FORMA_LYON: StoredOrganismeFormation = {
  id: "id-forma-lyon",
  numeroDeclarationActivite: FORMA_LYON.numeroDeclarationActivite,
  siret: FORMA_LYON.siret,
  adresse: fakeAdresse({ voie: "12 RUE DE LA REPUBLIQUE", codePostal: "69002", commune: "LYON" }),
  origineAdresse: ORIGINE_ADRESSE.SIRENE,
  statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
  sireneCheckedAt: SIRENE_CHECKED_AT,
  isRetire: false,
};

describe("buildImportPlan : écriture", () => {
  it("crée un organisme inconnu, sans changement ni retrait", () => {
    expect(buildImportPlan([], [CONTROLE, FORMA_LYON])).toEqual({
      renumbered: [],
      organismesFormation: [
        {
          ...CONTROLE,
          origineAdresse: ORIGINE_ADRESSE.LISTE_PUBLIQUE,
          statutDiffusion: null,
          sireneCheckedAt: null,
          isRetire: false,
        },
        {
          ...FORMA_LYON,
          origineAdresse: null,
          statutDiffusion: null,
          sireneCheckedAt: null,
          isRetire: false,
        },
      ],
      retireIds: [],
      changements: [],
    });
  });

  it("garde l'adresse de Sirene d'un organisme que la liste publie toujours sans adresse", () => {
    const { organismesFormation, changements } = buildImportPlan([STORED_FORMA_LYON], [FORMA_LYON]);

    expect(organismesFormation).toEqual([
      {
        ...FORMA_LYON,
        adresse: fakeAdresse({
          voie: "12 RUE DE LA REPUBLIQUE",
          codePostal: "69002",
          commune: "LYON",
        }),
        origineAdresse: ORIGINE_ADRESSE.SIRENE,
        statutDiffusion: STATUT_DIFFUSION.DIFFUSIBLE,
        sireneCheckedAt: SIRENE_CHECKED_AT,
        isRetire: false,
      },
    ]);
    expect(changements).toEqual([]);
  });

  it("ne redemande pas avant son tour un organisme dont Sirene ne connaît pas le SIRET", () => {
    const unknownToSirene = {
      ...STORED_FORMA_LYON,
      adresse: null,
      origineAdresse: null,
      statutDiffusion: null,
    };

    const { organismesFormation } = buildImportPlan([unknownToSirene], [FORMA_LYON]);

    expect(organismesFormation[0]).toMatchObject({
      origineAdresse: null,
      sireneCheckedAt: SIRENE_CHECKED_AT,
    });
  });

  it("redemande Sirene quand le SIRET change, en gardant l'ancienne adresse d'ici là", () => {
    const { organismesFormation, changements } = buildImportPlan(
      [STORED_FORMA_LYON],
      [{ ...FORMA_LYON, siret: "91234567800029" }],
    );

    expect(organismesFormation[0]).toMatchObject({
      siret: "91234567800029",
      adresse: STORED_FORMA_LYON.adresse,
      origineAdresse: ORIGINE_ADRESSE.SIRENE,
      sireneCheckedAt: null,
    });
    expect(changements).toEqual([
      {
        organismeFormationId: "id-forma-lyon",
        typeChangement: TYPE_CHANGEMENT.SIRET,
        previousValue: "91234567800011",
        newValue: "91234567800029",
      },
    ]);
  });

  it("prend l'adresse de la liste dès qu'elle en donne une, et note qu'elle a changé", () => {
    const { organismesFormation, changements } = buildImportPlan(
      [STORED_FORMA_LYON],
      [
        {
          ...FORMA_LYON,
          adresse: fakeAdresse({
            voie: "3 QUAI CLAUDE BERNARD",
            codePostal: "69007",
            commune: "LYON 07",
          }),
        },
      ],
    );

    expect(organismesFormation[0]).toMatchObject({
      adresse: expect.objectContaining({ voie: "3 QUAI CLAUDE BERNARD" }),
      origineAdresse: ORIGINE_ADRESSE.LISTE_PUBLIQUE,
      statutDiffusion: null,
      sireneCheckedAt: null,
    });
    expect(changements).toEqual([
      {
        organismeFormationId: "id-forma-lyon",
        typeChangement: TYPE_CHANGEMENT.ADRESSE,
        previousValue: "12 RUE DE LA REPUBLIQUE 69002 LYON",
        newValue: "3 QUAI CLAUDE BERNARD 69007 LYON 07",
      },
    ]);
  });

  it("ne note pas comme un changement la première adresse d'un organisme qui n'en avait pas", () => {
    const { changements } = buildImportPlan(
      [
        {
          ...STORED_CONTROLE,
          adresse: null,
          origineAdresse: null,
        },
      ],
      [CONTROLE],
    );

    expect(changements).toEqual([]);
  });

  it("redemande Sirene quand la liste ne donne plus l'adresse qu'elle donnait", () => {
    const { organismesFormation, changements } = buildImportPlan(
      [STORED_CONTROLE],
      [{ ...CONTROLE, adresse: null }],
    );

    expect(organismesFormation[0]).toMatchObject({
      adresse: expect.objectContaining({ voie: "4 ALLEE DU CARRE", commune: "GENNEVILLIERS" }),
      origineAdresse: null,
      sireneCheckedAt: null,
    });
    expect(changements).toEqual([]);
  });
});

describe("buildImportPlan : retrait", () => {
  it("retire un organisme absent de la liste", () => {
    const { organismesFormation, retireIds } = buildImportPlan(
      [STORED_CONTROLE, STORED_FORMA_LYON],
      [CONTROLE],
    );

    expect(organismesFormation).toHaveLength(1);
    expect(retireIds).toEqual(["id-forma-lyon"]);
  });

  it("ne retire pas une seconde fois un organisme déjà retiré", () => {
    const { retireIds } = buildImportPlan(
      [STORED_CONTROLE, { ...STORED_FORMA_LYON, isRetire: true }],
      [CONTROLE],
    );

    expect(retireIds).toEqual([]);
  });

  it("écrit de nouveau un organisme retiré qui revient dans la liste", () => {
    const { organismesFormation, retireIds } = buildImportPlan(
      [{ ...STORED_CONTROLE, isRetire: true }],
      [CONTROLE],
    );

    expect(organismesFormation).toHaveLength(1);
    expect(organismesFormation[0]?.isRetire).toBe(false);
    expect(retireIds).toEqual([]);
  });
});

describe("buildImportPlan : changement de numéro", () => {
  const NEW_NUMERO = "93130000013";
  const RENUMBERED: ImportedOrganismeFormation = {
    ...FORMA_LYON,
    numeroDeclarationActivite: NEW_NUMERO,
    previousNumerosDeclarationActivite: [FORMA_LYON.numeroDeclarationActivite],
    codeRegion: "93",
  };

  it("reconnaît un organisme connu sous son nouveau numéro et le note, sans le retirer", () => {
    const plan = buildImportPlan([STORED_FORMA_LYON], [RENUMBERED]);

    expect(plan.renumbered).toEqual([
      { id: "id-forma-lyon", numeroDeclarationActivite: NEW_NUMERO },
    ]);
    expect(plan.retireIds).toEqual([]);
    expect(plan.organismesFormation[0]).toMatchObject({
      numeroDeclarationActivite: NEW_NUMERO,
      adresse: STORED_FORMA_LYON.adresse,
      origineAdresse: ORIGINE_ADRESSE.SIRENE,
    });
    expect(plan.changements).toEqual([
      {
        organismeFormationId: "id-forma-lyon",
        typeChangement: TYPE_CHANGEMENT.NUMERO_DECLARATION_ACTIVITE,
        previousValue: FORMA_LYON.numeroDeclarationActivite,
        newValue: NEW_NUMERO,
      },
    ]);
  });

  it("ne renumérote pas quand l'ancien numéro figure encore dans la liste", () => {
    const plan = buildImportPlan([STORED_FORMA_LYON], [FORMA_LYON, RENUMBERED]);

    expect(plan.renumbered).toEqual([]);
    expect(plan.changements).toEqual([]);
  });

  it("crée et retire, dans le doute, quand deux nouveaux organismes citent le même ancien numéro", () => {
    const plan = buildImportPlan(
      [STORED_FORMA_LYON],
      [RENUMBERED, { ...RENUMBERED, numeroDeclarationActivite: "93130000021" }],
    );

    expect(plan.renumbered).toEqual([]);
    expect(plan.retireIds).toEqual(["id-forma-lyon"]);
    expect(plan.changements).toEqual([]);
  });

  it("crée et retire, dans le doute, quand un nouvel organisme cite deux anciens numéros disparus", () => {
    const plan = buildImportPlan(
      [STORED_CONTROLE, STORED_FORMA_LYON],
      [
        {
          ...RENUMBERED,
          previousNumerosDeclarationActivite: [
            CONTROLE.numeroDeclarationActivite,
            FORMA_LYON.numeroDeclarationActivite,
          ],
        },
      ],
    );

    expect(plan.renumbered).toEqual([]);
    expect(plan.retireIds).toEqual(["id-controle", "id-forma-lyon"]);
  });

  it.each([
    { order: "cité seul d'abord", isReversed: false },
    { order: "cité seul ensuite", isReversed: true },
  ])(
    "crée et retire, dans le doute, quand un ancien numéro est cité seul par un organisme et avec un autre par un second ($order)",
    ({ isReversed }) => {
      const listed = [
        RENUMBERED,
        {
          ...RENUMBERED,
          numeroDeclarationActivite: "93130000021",
          previousNumerosDeclarationActivite: [
            CONTROLE.numeroDeclarationActivite,
            FORMA_LYON.numeroDeclarationActivite,
          ],
        },
      ];

      const plan = buildImportPlan(
        [STORED_CONTROLE, STORED_FORMA_LYON],
        isReversed ? listed.toReversed() : listed,
      );

      expect(plan.renumbered).toEqual([]);
      expect(plan.retireIds).toEqual(["id-controle", "id-forma-lyon"]);
      expect(plan.changements).toEqual([]);
    },
  );
});
