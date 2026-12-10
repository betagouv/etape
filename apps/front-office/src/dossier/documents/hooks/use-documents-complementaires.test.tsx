// @vitest-environment jsdom
import type { KeyboardEvent } from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { KEY } from "@etape/ui/lib/keys";

import type { PieceJustificative } from "../../domain/piece-justificative";
import { NEW_DOCUMENT_TITLE, REMOVAL_KIND } from "../domain/document-complementaire";
import { DOCUMENTS_FIELD } from "../schema";
import { useDocumentsComplementaires } from "./use-documents-complementaires";
import { useDocumentsForm } from "./use-documents-form";

afterEach(cleanup);

const MO = 1_000_000;

function createFichier(name: string, size = MO): File {
  const fichier = new File([], name);
  Object.defineProperty(fichier, "size", { value: size });
  return fichier;
}

function createPiece(name: string): PieceJustificative {
  return { id: name, fichier: createFichier(name), dateDepot: new Date(2026, 10, 27) };
}

const BAC = createPiece("BAC.pdf");
const RELEVE = createPiece("releve-notes.pdf");
const BILAN = createPiece("bilan.pdf");

function renderSection() {
  const { result } = renderHook(() => {
    const { form } = useDocumentsForm();
    return { form, state: useDocumentsComplementaires(form) };
  });
  return result;
}

type Section = ReturnType<typeof renderSection>;

/** Deux documents déjà enregistrés, sans passer par la saisie. */
function seedDocuments(result: Section): void {
  act(() =>
    result.current.form.setValue(DOCUMENTS_FIELD.DOCUMENTS_COMPLEMENTAIRES, [
      { id: "bac", nomDocument: "Diplôme du BAC", piecesJustificatives: [BAC, RELEVE] },
      { id: "bilan", nomDocument: "Bilan de positionnement", piecesJustificatives: [BILAN] },
    ]),
  );
}

/** Le champ « Nom du document » du bloc ouvert, relié au formulaire comme le fait la vue. */
function mountNomField(result: Section): HTMLInputElement {
  const nom = document.createElement("input");
  document.body.append(nom);
  act(() => result.current.form.register(DOCUMENTS_FIELD.NOM_DOCUMENT).ref(nom));
  return nom;
}

describe("useDocumentsComplementaires", () => {
  it("ouvre le bloc de saisie sur les fichiers d'un dépôt, à la place de la carte de dépôt", () => {
    const result = renderSection();

    act(() => result.current.state.dropZone.addFichiers([createFichier("BAC.pdf")]));

    const { currentDocument, dropZone, announcement } = result.current.state;
    expect(currentDocument.isOpen).toBe(true);
    expect(currentDocument.documentId).toBeNull();
    expect(currentDocument.title).toBe(NEW_DOCUMENT_TITLE);
    expect(currentDocument.isFilled).toBe(false);
    expect(dropZone.isVisible).toBe(false);
    expect(announcement).toBe("BAC.pdf ajouté.");
    const pieces = result.current.form.getValues(DOCUMENTS_FIELD.PIECES_DOCUMENT);
    expect(pieces.map(({ fichier }) => fichier.name)).toEqual(["BAC.pdf"]);
  });

  it("garde la carte de dépôt et ses refus quand aucun fichier n'est accepté", () => {
    const result = renderSection();

    act(() => result.current.state.dropZone.addFichiers([createFichier("photo.heic")]));

    const { currentDocument, dropZone } = result.current.state;
    expect(currentDocument.isOpen).toBe(false);
    expect(dropZone.isVisible).toBe(true);
    expect(dropZone.rejections.map(({ name }) => name)).toEqual(["photo.heic"]);

    const [rejection] = dropZone.rejections;
    act(() => result.current.state.dropZone.dismissRejection(rejection?.id ?? ""));
    expect(result.current.state.dropZone.rejections).toEqual([]);
  });

  it("passe au bloc les refus d'un dépôt en partie accepté", () => {
    const result = renderSection();

    act(() =>
      result.current.state.dropZone.addFichiers([
        createFichier("BAC.pdf"),
        createFichier("photo.heic"),
      ]),
    );

    const { currentDocument, dropZone } = result.current.state;
    expect(currentDocument.isOpen).toBe(true);
    expect(currentDocument.initialRejections.map(({ name }) => name)).toEqual(["photo.heic"]);
    expect(dropZone.rejections).toEqual([]);
  });

  it("n'enregistre rien sans nom, et pose l'erreur sous le champ", async () => {
    const result = renderSection();
    act(() => result.current.state.dropZone.addFichiers([createFichier("BAC.pdf")]));

    await act(() => result.current.state.currentDocument.validate());

    const { form, state } = result.current;
    expect(state.currentDocument.isOpen).toBe(true);
    expect(state.list.documents).toEqual([]);
    expect(form.getFieldState(DOCUMENTS_FIELD.NOM_DOCUMENT).error?.message).toBe(
      "Veuillez saisir le nom du document.",
    );
  });

  it("enregistre le document sous son nom sans espaces, et referme le bloc", async () => {
    const result = renderSection();
    act(() => result.current.state.dropZone.addFichiers([createFichier("BAC.pdf")]));
    act(() => result.current.form.setValue(DOCUMENTS_FIELD.NOM_DOCUMENT, "  Diplôme du BAC "));
    expect(result.current.state.currentDocument.isFilled).toBe(true);

    await act(() => result.current.state.currentDocument.validate());

    const { form, state } = result.current;
    expect(state.currentDocument.isOpen).toBe(false);
    expect(state.dropZone.isVisible).toBe(true);
    expect(state.list.documents).toHaveLength(1);
    expect(state.list.documents[0]?.nomDocument).toBe("Diplôme du BAC");
    expect(
      state.list.documents[0]?.piecesJustificatives.map(({ fichier }) => fichier.name),
    ).toEqual(["BAC.pdf"]);
    expect(state.announcement).toBe("Document «\u00a0Diplôme du BAC\u00a0» enregistré.");
    expect(form.getValues(DOCUMENTS_FIELD.CURRENT_DOCUMENT_COMPLEMENTAIRE)).toEqual({
      nomDocument: "",
      piecesJustificatives: [],
    });
  });

  it("abandonne un nouveau document sans rien enregistrer", () => {
    const result = renderSection();
    act(() => result.current.state.dropZone.addFichiers([createFichier("BAC.pdf")]));
    act(() => result.current.form.setValue(DOCUMENTS_FIELD.NOM_DOCUMENT, "Diplôme du BAC"));

    act(() => result.current.state.currentDocument.cancel());

    const { form, state } = result.current;
    expect(state.currentDocument.isOpen).toBe(false);
    expect(state.list.documents).toEqual([]);
    expect(form.getValues(DOCUMENTS_FIELD.NOM_DOCUMENT)).toBe("");
    expect(state.announcement).toBe("Saisie du nouveau document annulée.");
  });

  it("rouvre un document à renommer, puis le remplace à sa place", async () => {
    const result = renderSection();
    seedDocuments(result);
    const [bac] = result.current.state.list.documents;
    if (!bac) throw new Error("document attendu");

    act(() => result.current.state.list.edit(bac));
    expect(result.current.state.currentDocument.title).toBe("Diplôme du BAC");
    expect(result.current.form.getValues(DOCUMENTS_FIELD.PIECES_DOCUMENT)).toEqual([BAC, RELEVE]);

    act(() =>
      result.current.form.setValue(DOCUMENTS_FIELD.NOM_DOCUMENT, "Diplôme du baccalauréat"),
    );
    await act(() => result.current.state.currentDocument.validate());

    const { state } = result.current;
    expect(state.list.documents.map(({ id, nomDocument }) => [id, nomDocument])).toEqual([
      ["bac", "Diplôme du baccalauréat"],
      ["bilan", "Bilan de positionnement"],
    ]);
    expect(state.announcement).toBe("Document «\u00a0Diplôme du baccalauréat\u00a0» modifié.");
  });

  it("garde le nom et les fichiers d'avant quand on annule la modification", () => {
    const result = renderSection();
    seedDocuments(result);
    const [bac] = result.current.state.list.documents;
    if (!bac) throw new Error("document attendu");
    act(() => result.current.state.list.edit(bac));
    act(() => {
      result.current.form.setValue(DOCUMENTS_FIELD.NOM_DOCUMENT, "Autre nom");
      result.current.form.setValue(DOCUMENTS_FIELD.PIECES_DOCUMENT, [BAC]);
    });

    act(() => result.current.state.currentDocument.cancel());

    const { state } = result.current;
    expect(state.list.documents[0]).toEqual(bac);
    expect(state.announcement).toBe(
      "Modification du document «\u00a0Diplôme du BAC\u00a0» annulée.",
    );
  });

  it("ne rouvre pas un second document pendant une saisie : sa carte dit pourquoi", () => {
    const result = renderSection();
    seedDocuments(result);
    const [bac, bilan] = result.current.state.list.documents;
    if (!bac || !bilan) throw new Error("documents attendus");
    act(() => result.current.state.list.edit(bac));

    act(() => result.current.state.list.edit(bilan));

    const { state } = result.current;
    expect(state.currentDocument.documentId).toBe("bac");
    expect(state.list.blockedDocumentId).toBe("bilan");
    expect(state.announcement).toBe(
      "Enregistrez ou annulez le document en cours avant de renommer celui-ci.",
    );
  });

  it("change les fichiers d'un document enregistré depuis sa carte", () => {
    const result = renderSection();
    seedDocuments(result);

    act(() => result.current.state.list.changePieces("bac", [BAC]));

    expect(result.current.state.list.documents[0]?.piecesJustificatives).toEqual([BAC]);
    expect(result.current.state.list.documents[1]?.piecesJustificatives).toEqual([BILAN]);
  });

  it("supprime un document après confirmation, et rend le focus au suivant", () => {
    const result = renderSection();
    seedDocuments(result);
    const [bac] = result.current.state.list.documents;
    if (!bac) throw new Error("document attendu");
    const editBilanButton = document.createElement("button");
    document.body.append(editBilanButton);
    act(() => result.current.state.list.registerEditButton("bilan")(editBilanButton));

    act(() => result.current.state.list.requestRemoval(bac));
    expect(result.current.state.removalDialog.removal?.kind).toBe(REMOVAL_KIND.DOCUMENT);
    expect(result.current.state.removalDialog.isRemovalOpen).toBe(true);

    act(() => result.current.state.removalDialog.confirmRemoval());
    act(() => result.current.state.removalDialog.restoreFocusAfterRemoval());

    const { state } = result.current;
    expect(state.removalDialog.isRemovalOpen).toBe(false);
    expect(state.list.documents.map(({ id }) => id)).toEqual(["bilan"]);
    expect(state.announcement).toBe("Document «\u00a0Diplôme du BAC\u00a0» supprimé.");
    expect(document.activeElement).toBe(editBilanButton);
    editBilanButton.remove();
  });

  it("ne supprime rien quand on renonce, et rend le focus à la corbeille", () => {
    const result = renderSection();
    seedDocuments(result);
    const [bac] = result.current.state.list.documents;
    if (!bac) throw new Error("document attendu");
    const removeBacButton = document.createElement("button");
    document.body.append(removeBacButton);
    act(() => result.current.state.list.registerRemoveButton("bac")(removeBacButton));

    act(() => result.current.state.list.requestRemoval(bac));
    act(() => result.current.state.removalDialog.cancelRemoval());
    act(() => result.current.state.removalDialog.restoreFocusAfterRemoval());

    expect(result.current.state.list.documents).toHaveLength(2);
    expect(document.activeElement).toBe(removeBacButton);
    removeBacButton.remove();
  });

  it("rend le focus au nom quand on supprime le seul document pendant une nouvelle saisie", async () => {
    const result = renderSection();
    act(() =>
      result.current.form.setValue(DOCUMENTS_FIELD.DOCUMENTS_COMPLEMENTAIRES, [
        { id: "bac", nomDocument: "Diplôme du BAC", piecesJustificatives: [BAC] },
      ]),
    );
    act(() => result.current.state.dropZone.addFichiers([createFichier("bilan.pdf")]));
    const nom = mountNomField(result);
    const [bac] = result.current.state.list.documents;
    if (!bac) throw new Error("document attendu");

    act(() => result.current.state.list.requestRemoval(bac));
    act(() => result.current.state.removalDialog.confirmRemoval());
    act(() => result.current.state.removalDialog.restoreFocusAfterRemoval());

    expect(result.current.state.currentDocument.isOpen).toBe(true);
    await waitFor(() => expect(document.activeElement).toBe(nom));
    nom.remove();
  });

  it("rend le focus au nom quand le document suivant est celui qu'on renomme", async () => {
    const result = renderSection();
    seedDocuments(result);
    const [bac, bilan] = result.current.state.list.documents;
    if (!bac || !bilan) throw new Error("documents attendus");
    act(() => result.current.state.list.edit(bilan));
    const nom = mountNomField(result);

    act(() => result.current.state.list.requestRemoval(bac));
    act(() => result.current.state.removalDialog.confirmRemoval());
    act(() => result.current.state.removalDialog.restoreFocusAfterRemoval());

    expect(result.current.state.currentDocument.documentId).toBe(bilan.id);
    await waitFor(() => expect(document.activeElement).toBe(nom));
    nom.remove();
  });

  it("supprime un document avec son dernier fichier", () => {
    const result = renderSection();
    seedDocuments(result);
    const bilan = result.current.state.list.documents[1];
    if (!bilan) throw new Error("document attendu");

    act(() => result.current.state.list.requestLastPieceRemoval(bilan));
    expect(result.current.state.removalDialog.removal?.kind).toBe(REMOVAL_KIND.LAST_PIECE);
    act(() => result.current.state.removalDialog.confirmRemoval());

    expect(result.current.state.list.documents.map(({ id }) => id)).toEqual(["bac"]);
  });

  it("referme le bloc d'un nouveau document quand on en retire le dernier fichier", () => {
    const result = renderSection();
    seedDocuments(result);
    act(() => result.current.state.dropZone.addFichiers([createFichier("BAC.pdf")]));

    act(() => result.current.state.currentDocument.removeLastPiece());
    expect(result.current.state.removalDialog.removal?.isCurrent).toBe(true);
    act(() => result.current.state.removalDialog.confirmRemoval());

    const { state } = result.current;
    expect(state.currentDocument.isOpen).toBe(false);
    expect(state.list.documents).toHaveLength(2);
    expect(state.announcement).toBe("Nouveau document supprimé.");
  });

  it("supprime le document qu'on renomme quand on retire le dernier fichier du bloc", () => {
    const result = renderSection();
    seedDocuments(result);
    const bilan = result.current.state.list.documents[1];
    if (!bilan) throw new Error("document attendu");
    act(() => result.current.state.list.edit(bilan));

    act(() => result.current.state.currentDocument.removeLastPiece());
    act(() => result.current.state.removalDialog.confirmRemoval());

    const { state } = result.current;
    expect(state.currentDocument.isOpen).toBe(false);
    expect(state.list.documents.map(({ id }) => id)).toEqual(["bac"]);
    expect(state.announcement).toBe("Document «\u00a0Bilan de positionnement\u00a0» supprimé.");
  });

  it("nomme le document enregistré quand on retire le dernier fichier d'un document qu'on renomme", () => {
    const result = renderSection();
    seedDocuments(result);
    const bilan = result.current.state.list.documents[1];
    if (!bilan) throw new Error("document attendu");
    act(() => result.current.state.list.edit(bilan));
    act(() => result.current.form.setValue(DOCUMENTS_FIELD.NOM_DOCUMENT, ""));

    act(() => result.current.state.currentDocument.removeLastPiece());
    expect(result.current.state.removalDialog.removal?.document.nomDocument).toBe(
      "Bilan de positionnement",
    );
    act(() => result.current.state.removalDialog.confirmRemoval());

    expect(result.current.state.announcement).toBe(
      "Document «\u00a0Bilan de positionnement\u00a0» supprimé.",
    );
  });

  it("ignore un dépôt dans la carte de dépôt quand un bloc est déjà ouvert", () => {
    const result = renderSection();
    act(() => result.current.state.dropZone.addFichiers([createFichier("BAC.pdf")]));

    act(() => result.current.state.dropZone.addFichiers([createFichier("releve-notes.pdf")]));

    const pieces = result.current.form.getValues(DOCUMENTS_FIELD.PIECES_DOCUMENT);
    expect(pieces.map(({ fichier }) => fichier.name)).toEqual(["BAC.pdf"]);
  });

  it("enregistre le document par Entrée dans le nom, sans envoyer le volet ni couper une composition", async () => {
    const result = renderSection();
    act(() => result.current.state.dropZone.addFichiers([createFichier("BAC.pdf")]));
    act(() => result.current.form.setValue(DOCUMENTS_FIELD.NOM_DOCUMENT, "Diplôme du BAC"));
    const preventDefault = vi.fn();
    const pressKey = (key: string, isComposing = false) =>
      ({
        key,
        preventDefault,
        nativeEvent: { isComposing },
      }) as unknown as KeyboardEvent<HTMLInputElement>;

    act(() => result.current.state.currentDocument.saveOnEnter(pressKey("a")));
    act(() => result.current.state.currentDocument.saveOnEnter(pressKey(KEY.ENTER, true)));
    expect(preventDefault).not.toHaveBeenCalled();
    expect(result.current.state.list.documents).toEqual([]);

    await act(async () => result.current.state.currentDocument.saveOnEnter(pressKey(KEY.ENTER)));
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(result.current.state.list.documents.map(({ nomDocument }) => nomDocument)).toEqual([
      "Diplôme du BAC",
    ]);
  });
});
