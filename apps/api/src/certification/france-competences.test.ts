import { describe, expect, it } from "vitest";
import { ZodError } from "zod";

import { REPERTOIRE_CERTIFICATION, STATUT_CERTIFICATION } from "./certification.types.js";
import {
  buildExportResourcesUrl,
  findLatestExport,
  parseCertifications,
  type ExportResourcesResponse,
} from "./france-competences.js";

const RESOURCES_URL = "https://data.test/api/2/datasets/rncp/resources";
const NOW = new Date("2026-12-04T03:00:00.000Z");

const BP_BOULANGER = `
  <FICHE>
    <ID_FICHE>29658</ID_FICHE>
    <NUMERO_FICHE>RNCP41937</NUMERO_FICHE>
    <INTITULE>Boulanger</INTITULE>
    <ABREGE><CODE>BP</CODE><LIBELLE>Brevet professionnel</LIBELLE></ABREGE>
    <NOMENCLATURE_EUROPE><NIVEAU>NIV4</NIVEAU><LIBELLE>Niveau 4</LIBELLE></NOMENCLATURE_EUROPE>
    <CERTIFICATEURS>
      <CERTIFICATEUR>
        <SIRET_CERTIFICATEUR>11004301500012</SIRET_CERTIFICATEUR>
        <NOM_CERTIFICATEUR>MINISTERE DE L'EDUCATION NATIONALE</NOM_CERTIFICATEUR>
        <ETAT_CERTIFICATEUR>Actif</ETAT_CERTIFICATEUR>
      </CERTIFICATEUR>
      <CERTIFICATEUR>
        <NOM_CERTIFICATEUR>Ministère chargé de la santé</NOM_CERTIFICATEUR>
        <ETAT_CERTIFICATEUR>Actif</ETAT_CERTIFICATEUR>
      </CERTIFICATEUR>
      <CERTIFICATEUR>
        <SIRET_CERTIFICATEUR>78435466400029</SIRET_CERTIFICATEUR>
        <NOM_CERTIFICATEUR>FEDERATION ENTREPRISES BOULANGERIE</NOM_CERTIFICATEUR>
        <ETAT_CERTIFICATEUR>Inactif</ETAT_CERTIFICATEUR>
      </CERTIFICATEUR>
    </CERTIFICATEURS>
    <SI_JURY_CA><ACTIF>Non</ACTIF></SI_JURY_CA>
    <BLOCS_COMPETENCES>
      <BLOC_COMPETENCES><CODE>RNCP41937BC01</CODE><LIBELLE>Réalisation d'une commande</LIBELLE></BLOC_COMPETENCES>
    </BLOCS_COMPETENCES>
    <ACTIF>Oui</ACTIF>
  </FICHE>`;

function fiche(numeroFiche: string, body: string): string {
  return `<FICHE><NUMERO_FICHE>${numeroFiche}</NUMERO_FICHE>${body}</FICHE>`;
}

function certificateur(nom: string, siret?: string): string {
  const siretTag = siret === undefined ? "" : `<SIRET_CERTIFICATEUR>${siret}</SIRET_CERTIFICATEUR>`;
  return `<CERTIFICATEUR>${siretTag}<NOM_CERTIFICATEUR>${nom}</NOM_CERTIFICATEUR><ETAT_CERTIFICATEUR>Actif</ETAT_CERTIFICATEUR></CERTIFICATEUR>`;
}

function exportXml(...fiches: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<FICHES><VERSION_FLUX>4.1</VERSION_FLUX>${fiches.join("")}</FICHES>\n`;
}

/** Par petits morceaux, comme le flux décompressé : une coupure peut tomber au milieu d'un caractère. */
async function* inChunks(xml: string, size = 7): AsyncGenerator<Uint8Array> {
  const bytes = new TextEncoder().encode(xml);
  for (let start = 0; start < bytes.length; start += size) {
    yield bytes.subarray(start, start + size);
  }
}

function resource(title: string, lastModified: string): ExportResourcesResponse["data"][number] {
  return {
    title,
    url: `https://static.data.test/${title}`,
    last_modified: lastModified,
  };
}

describe("buildExportResourcesUrl", () => {
  it.each([
    [REPERTOIRE_CERTIFICATION.RNCP, "export-fiches-rncp-v4-1-"],
    [REPERTOIRE_CERTIFICATION.RS, "export-fiches-rs-v4-1-"],
  ])(
    "cherche les exports XML du %s, avec le slash final qui évite la redirection",
    (repertoire, search) => {
      expect(String(buildExportResourcesUrl(RESOURCES_URL, repertoire))).toBe(
        `${RESOURCES_URL}/?q=${search}&page_size=10`,
      );
    },
  );
});

describe("findLatestExport", () => {
  it("prend le zip XML le plus récent du répertoire, quel que soit l'ordre de la réponse", () => {
    const { fileName, url } = findLatestExport(
      {
        data: [
          resource("export-fiches-rs-v4-1-2026-12-02.zip", "2026-12-02T02:01:23.000000+00:00"),
          resource("export-fiches-rs-v4-1-2026-12-03.zip", "2026-12-03T02:02:09.393000+00:00"),
          resource("export-fiches-rncp-v4-1-2026-12-04.zip", "2026-12-04T02:01:53.000000+00:00"),
          resource("export-fiches-csv-2026-12-04.zip", "2026-12-04T02:00:26.000000+00:00"),
        ],
      },
      REPERTOIRE_CERTIFICATION.RS,
      NOW,
    );

    expect(fileName).toBe("export-fiches-rs-v4-1-2026-12-03.zip");
    expect(String(url)).toBe("https://static.data.test/export-fiches-rs-v4-1-2026-12-03.zip");
  });

  it("refuse une réponse sans export XML du répertoire", () => {
    const response = {
      data: [resource("export-fiches-rs-v4-1-2026-12-03.zip", "2026-12-03T02:02:09.393000+00:00")],
    };

    expect(() => findLatestExport(response, REPERTOIRE_CERTIFICATION.RNCP, NOW)).toThrow(
      "Aucun export XML du RNCP sur data.gouv",
    );
  });

  it("accepte un dernier export de 7 jours : France compétences ne publie pas chaque jour", () => {
    const response = {
      data: [resource("export-fiches-rs-v4-1-2026-11-27.zip", "2026-11-27T03:00:00.000000+00:00")],
    };

    expect(findLatestExport(response, REPERTOIRE_CERTIFICATION.RS, NOW).fileName).toBe(
      "export-fiches-rs-v4-1-2026-11-27.zip",
    );
  });

  it("refuse un dernier export de plus de 7 jours : la réponse n'a pas le plus récent", () => {
    const response = {
      data: [
        resource("export-fiches-rs-v4-1-2026-11-27.zip", "2026-11-27T02:02:05.946000+00:00"),
        resource("export-fiches-rs-v4-1-2026-11-26.zip", "2026-11-26T02:01:31.822000+00:00"),
      ],
    };

    expect(() => findLatestExport(response, REPERTOIRE_CERTIFICATION.RS, NOW)).toThrow(
      "Le dernier export XML du RS sur data.gouv a plus de 7 jours : export-fiches-rs-v4-1-2026-11-27.zip",
    );
  });
});

describe("parseCertifications", () => {
  it("lit une fiche et ses certificateurs, avec ou sans SIRET, actifs ou non", async () => {
    await expect(parseCertifications(inChunks(exportXml(BP_BOULANGER)))).resolves.toEqual([
      {
        numeroFiche: "RNCP41937",
        repertoire: REPERTOIRE_CERTIFICATION.RNCP,
        intitule: "Boulanger",
        abrege: "BP",
        niveau: 4,
        statut: STATUT_CERTIFICATION.ACTIVE,
        certificateurs: [
          { siret: "11004301500012", nom: "MINISTERE DE L'EDUCATION NATIONALE", isInactif: false },
          { siret: null, nom: "Ministère chargé de la santé", isInactif: false },
          { siret: "78435466400029", nom: "FEDERATION ENTREPRISES BOULANGERIE", isInactif: true },
        ],
      },
    ]);
  });

  it("lit une fiche RS, sans niveau ni abrégé", async () => {
    const xml = exportXml(
      fiche("RS5547", "<INTITULE>Instructeur ULM</INTITULE><CERTIFICATEURS/><ACTIF>Non</ACTIF>"),
    );

    await expect(parseCertifications(inChunks(xml))).resolves.toEqual([
      {
        numeroFiche: "RS5547",
        repertoire: REPERTOIRE_CERTIFICATION.RS,
        intitule: "Instructeur ULM",
        abrege: null,
        niveau: null,
        statut: STATUT_CERTIFICATION.INACTIVE,
        certificateurs: [],
      },
    ]);
  });

  it("réduit les espaces et les retours à la ligne d'un intitulé et d'un nom", async () => {
    const xml = exportXml(
      fiche(
        "RNCP181",
        `<INTITULE> Technicien supérieur  en contrôle \n</INTITULE>
         <CERTIFICATEURS>${certificateur("MINISTERE\n DU  TRAVAIL &amp; DE L'EMPLOI")}</CERTIFICATEURS>
         <ACTIF>Oui</ACTIF>`,
      ),
    );

    const [certification] = await parseCertifications(inChunks(xml));

    expect(certification).toMatchObject({
      intitule: "Technicien supérieur en contrôle",
      certificateurs: [{ nom: "MINISTERE DU TRAVAIL & DE L'EMPLOI" }],
    });
  });

  it("ne garde ni l'abrégé « Autre » ni un niveau hors nomenclature", async () => {
    const xml = exportXml(
      fiche(
        "RNCP183",
        `<INTITULE>Monteur</INTITULE><ABREGE><CODE>Autre</CODE></ABREGE>
         <NOMENCLATURE_EUROPE><NIVEAU>REPRISE</NIVEAU></NOMENCLATURE_EUROPE><ACTIF>Non</ACTIF>`,
      ),
    );

    const [certification] = await parseCertifications(inChunks(xml));

    expect(certification).toMatchObject({ abrege: null, niveau: null });
  });

  it("garde une seule fois une fiche ou un certificateur en double, dans sa dernière version", async () => {
    const ministere = certificateur("Ministère chargé de la santé");
    const xml = exportXml(
      fiche("RNCP41937", "<INTITULE>Boulanger</INTITULE><ACTIF>Oui</ACTIF>"),
      fiche(
        "RNCP41937",
        `<INTITULE>Boulanger pâtissier</INTITULE>
         <CERTIFICATEURS>${ministere}${ministere}</CERTIFICATEURS><ACTIF>Oui</ACTIF>`,
      ),
    );

    await expect(parseCertifications(inChunks(xml))).resolves.toMatchObject([
      {
        intitule: "Boulanger pâtissier",
        certificateurs: [{ siret: null, nom: "Ministère chargé de la santé" }],
      },
    ]);
  });

  it.each([
    [
      "un numéro de fiche hors RNCP et RS",
      fiche("XYZ1", "<INTITULE>x</INTITULE><ACTIF>Oui</ACTIF>"),
    ],
    ["une fiche sans intitulé", fiche("RNCP1", "<ACTIF>Oui</ACTIF>")],
    ["un statut inconnu", fiche("RNCP1", "<INTITULE>x</INTITULE><ACTIF>Peut-être</ACTIF>")],
    [
      "un SIRET mal formé",
      fiche(
        "RNCP1",
        `<INTITULE>x</INTITULE><CERTIFICATEURS>${certificateur("y", "123")}</CERTIFICATEURS><ACTIF>Oui</ACTIF>`,
      ),
    ],
  ])("refuse %s", async (_case, invalidFiche) => {
    await expect(parseCertifications(inChunks(exportXml(invalidFiche)))).rejects.toThrow(ZodError);
  });

  it("refuse un export coupé en route", async () => {
    const xml = exportXml(BP_BOULANGER, BP_BOULANGER);
    const truncated = xml.slice(0, xml.length - BP_BOULANGER.length / 2);

    await expect(parseCertifications(inChunks(truncated))).rejects.toThrow("unclosed tag");
  });
});
