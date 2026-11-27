import { describe, expect, it } from "vitest";

import type { PieceJustificative } from "../../domain/piece-justificative";
import {
  createCurrentDocumentComplementaire,
  createDocumentComplementaire,
  findOpenDocumentComplementaireFields,
  formatEditLabel,
  formatRemovalMessage,
  formatSaveAnnouncement,
  isDocumentComplementaireFilled,
  NOM_DOCUMENT_PATH,
  REMOVAL_KIND,
} from "./document-complementaire";

function createPiece(name: string): PieceJustificative {
  return { id: name, fichier: new File(["x"], name), dateDepot: new Date(2026, 10, 27) };
}

const BAC = createPiece("BAC.pdf");
const RELEVE = createPiece("releve-notes.pdf");

describe("findOpenDocumentComplementaireFields", () => {
  it("n'exige le nom que tant que le bloc de saisie est ouvert", () => {
    expect(findOpenDocumentComplementaireFields(true)).toEqual([NOM_DOCUMENT_PATH]);
    expect(findOpenDocumentComplementaireFields(false)).toEqual([]);
  });
});

describe("isDocumentComplementaireFilled", () => {
  it("demande un nom et au moins un fichier", () => {
    expect(
      isDocumentComplementaireFilled({ nomDocument: "Diplôme", piecesJustificatives: [BAC] }),
    ).toBe(true);
    expect(isDocumentComplementaireFilled({ nomDocument: "  ", piecesJustificatives: [BAC] })).toBe(
      false,
    );
    expect(
      isDocumentComplementaireFilled({ nomDocument: "Diplôme", piecesJustificatives: [] }),
    ).toBe(false);
  });
});

describe("createDocumentComplementaire", () => {
  it("enregistre la saisie sous cet `id`, sans les espaces autour du nom", () => {
    expect(
      createDocumentComplementaire("a", {
        nomDocument: "  Diplôme du BAC ",
        piecesJustificatives: [BAC],
      }),
    ).toEqual({ id: "a", nomDocument: "Diplôme du BAC", piecesJustificatives: [BAC] });
  });

  it("rouvre un document enregistré dans la saisie, sans son `id`", () => {
    expect(
      createCurrentDocumentComplementaire({
        id: "a",
        nomDocument: "Diplôme du BAC",
        piecesJustificatives: [BAC],
      }),
    ).toEqual({ nomDocument: "Diplôme du BAC", piecesJustificatives: [BAC] });
  });
});

describe("textes", () => {
  it("nomme le document entre guillemets dans les boutons et les annonces", () => {
    expect(formatEditLabel("Diplôme du BAC")).toBe(
      "Renommer le document «\u00a0Diplôme du BAC\u00a0»",
    );
    expect(formatSaveAnnouncement("Diplôme du BAC")).toBe(
      "Document «\u00a0Diplôme du BAC\u00a0» enregistré.",
    );
  });

  it("dit ce que la corbeille du document emporte, au singulier comme au pluriel", () => {
    expect(
      formatRemovalMessage(REMOVAL_KIND.DOCUMENT, {
        nomDocument: "Diplôme du BAC",
        piecesJustificatives: [BAC],
      }),
    ).toBe("Supprimer le document «\u00a0Diplôme du BAC\u00a0» et son fichier\u00a0?");
    expect(
      formatRemovalMessage(REMOVAL_KIND.DOCUMENT, {
        nomDocument: "Diplôme du BAC",
        piecesJustificatives: [BAC, RELEVE],
      }),
    ).toBe("Supprimer le document «\u00a0Diplôme du BAC\u00a0» et ses fichiers\u00a0?");
  });

  it("dit que le dernier fichier emporte le document, nommé ou non", () => {
    expect(
      formatRemovalMessage(REMOVAL_KIND.DERNIERE_PIECE, {
        nomDocument: "Diplôme du BAC",
        piecesJustificatives: [BAC],
      }),
    ).toBe("Supprimer le fichier supprimera aussi le document «\u00a0Diplôme du BAC\u00a0».");
    expect(
      formatRemovalMessage(REMOVAL_KIND.DERNIERE_PIECE, {
        nomDocument: " ",
        piecesJustificatives: [BAC],
      }),
    ).toBe("Supprimer le fichier supprimera aussi le nouveau document.");
  });
});
