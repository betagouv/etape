import { parse } from "csv-parse/sync";
import { describe, expect, it } from "vitest";

import { fakeAdresse } from "../etablissement/adresse-etablissement.fake.js";
import { LISTE_PUBLIQUE_CSV_OPTIONS, readListePublique } from "./liste-publique.js";
import type { ImportedOrganismeFormation, ListePublique } from "./organisme-formation.types.js";

// Les colonnes lues, plus une ignorée, et le point-virgule final de chaque ligne du fichier.
const HEADER =
  "numeroDeclarationActivite;numerosDeclarationActivitePrecedent;denomination;siren;siretEtablissementDeclarant;" +
  "adressePhysiqueOrganismeFormation.voie;adressePhysiqueOrganismeFormation.codePostal;adressePhysiqueOrganismeFormation.ville;" +
  "adressePhysiqueOrganismeFormation.codeRegion;certifications.actionsDeFormation;certifications.bilansDeCompetences;" +
  "certifications.VAE;certifications.actionsDeFormationParApprentissage;";

const CONTROLE_ROW =
  '"11756782875";"11756782875";"01 CONTROLE";"335060307";"33506030700097";"4 ALLEE DU CARRE";"92230";"GENNEVILLIERS";"11";true;false;false;false;';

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

async function* toRows(csv: string): AsyncGenerator<unknown> {
  yield* parse(csv, LISTE_PUBLIQUE_CSV_OPTIONS);
}

function read(...lines: string[]): Promise<ListePublique> {
  return readListePublique(toRows([HEADER, ...lines].join("\r\n")));
}

describe("readListePublique", () => {
  it("lit un organisme avec son adresse et ses certifications Qualiopi", async () => {
    await expect(read(CONTROLE_ROW)).resolves.toEqual({
      organismesFormation: [CONTROLE],
      invalidRowCount: 0,
    });
  });

  it("lit sans adresse ni certification un organisme dont ces colonnes sont vides", async () => {
    const { organismesFormation } = await read(
      '"84691234569";"84691234569";"FORMA LYON";"912345678";"91234567800011";"";"";"";"84";;;;;',
    );

    expect(organismesFormation).toEqual([
      {
        ...CONTROLE,
        numeroDeclarationActivite: "84691234569",
        denomination: "FORMA LYON",
        siret: "91234567800011",
        adresse: null,
        codeRegion: "84",
        isQualiopiActionFormation: false,
      },
    ]);
  });

  it("garde la voie d'un seul tenant, sans numéro ni code commune", async () => {
    const {
      organismesFormation: [organismeFormation],
    } = await read(CONTROLE_ROW);

    expect(organismeFormation?.adresse).toEqual({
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
    });
  });

  it("écarte l'adresse dont le code postal n'a pas cinq chiffres, et garde l'organisme", async () => {
    const { organismesFormation, invalidRowCount } = await read(
      CONTROLE_ROW.replace('"92230"', '"1320"'),
    );

    expect(organismesFormation).toEqual([{ ...CONTROLE, adresse: null }]);
    expect(invalidRowCount).toBe(0);
  });

  it("retire les espaces en trop de la dénomination et l'espace finale du SIRET", async () => {
    const { organismesFormation } = await read(
      '"11756782875";"11756782875";" 01  CONTROLE ";"335060307";"33506030700097 ";"4 ALLEE DU CARRE";"92230";"GENNEVILLIERS";"11";true;false;false;false;',
    );

    expect(organismesFormation).toEqual([CONTROLE]);
  });

  it("trie les numéros précédents et en retire le numéro courant, quel que soit leur ordre", async () => {
    const { organismesFormation } = await read(
      CONTROLE_ROW.replace(
        '"11756782875";"11756782875"',
        '"11756782875";"11930571893,11756782875,11750000075"',
      ),
    );

    expect(organismesFormation[0]?.previousNumerosDeclarationActivite).toEqual([
      "11750000075",
      "11930571893",
    ]);
  });

  it("accepte un numéro de déclaration d'activité qui porte une lettre", async () => {
    const { organismesFormation, invalidRowCount } = await read(
      CONTROLE_ROW.replaceAll("11756782875", "9313P010213"),
    );

    expect(organismesFormation[0]?.numeroDeclarationActivite).toBe("9313P010213");
    expect(invalidRowCount).toBe(0);
  });

  it("écarte et compte une ligne illisible, sans perdre les autres", async () => {
    await expect(
      read(
        CONTROLE_ROW.replaceAll("11756782875", "11750000075").replace(
          "33506030700097",
          "3350603070009",
        ),
        CONTROLE_ROW,
      ),
    ).resolves.toEqual({ organismesFormation: [CONTROLE], invalidRowCount: 1 });
  });

  it("ne garde que la dernière version d'un numéro présent deux fois", async () => {
    const { organismesFormation } = await read(
      CONTROLE_ROW.replace("01 CONTROLE", "ANCIEN NOM"),
      CONTROLE_ROW,
    );

    expect(organismesFormation).toEqual([CONTROLE]);
  });

  it("écarte toutes les lignes quand une colonne attendue a disparu de l'en-tête", async () => {
    const csv = [HEADER.replace("siretEtablissementDeclarant", "siret"), CONTROLE_ROW].join("\r\n");

    await expect(readListePublique(toRows(csv))).resolves.toEqual({
      organismesFormation: [],
      invalidRowCount: 1,
    });
  });
});
