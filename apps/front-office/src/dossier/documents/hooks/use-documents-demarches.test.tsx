// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { EMPTY_CURRENT_DEMARCHE, type Demarche } from "../../domain/demarche";
import { OUI_NON } from "../../domain/oui-non";
import type { PieceJustificative } from "../../domain/piece-justificative";
import {
  DEMARCHES_DECOUVERTE_TEXTS,
  TYPE_DEMARCHE,
  type TypeDemarche,
} from "../../futur-metier/domain/type-demarche";
import { createDemarchesDecouverteBinding } from "../../futur-metier/hooks/use-demarches-decouverte";
import { useFuturMetierForm } from "../../futur-metier/hooks/use-futur-metier-form";
import { FUTUR_METIER_FIELD, type FuturMetierFormData } from "../../futur-metier/schema";
import { useDocumentsDemarches } from "./use-documents-demarches";

afterEach(cleanup);

/** Le hook sur le formulaire « Mon futur métier », « oui » répondu et le volet rempli de `values`. */
function renderDocumentsDemarches(values: Partial<FuturMetierFormData> = {}) {
  const { result } = renderHook(() => {
    const { form } = useFuturMetierForm();
    const demarches = useDocumentsDemarches(
      form,
      createDemarchesDecouverteBinding(form),
      DEMARCHES_DECOUVERTE_TEXTS,
    );
    return { form, demarches };
  });
  act(() => {
    const { form } = result.current;
    form.reset({ ...form.getValues(), demarcheDecouverte: OUI_NON.OUI, ...values });
  });
  return result;
}

function createDemarche(id: string, typeDemarche: TypeDemarche): Demarche<TypeDemarche> {
  return {
    id,
    typeDemarche,
    precisionTypeDemarche: "",
    apportDemarche: "J’ai découvert le métier.",
    piecesJustificatives: [],
  };
}

const ATTESTATION: PieceJustificative = {
  id: "attestation",
  fichier: new File(["x"], "attestation-immersion.pdf"),
  dateDepot: new Date(2026, 10, 26),
};

/** Une pièce ajoutée à la saisie d'une démarche modifiée, pas encore validée. */
const SAISIE: PieceJustificative = {
  id: "saisie",
  fichier: new File(["x"], "saisie.pdf"),
  dateDepot: new Date(2026, 10, 26),
};

describe("useDocumentsDemarches", () => {
  it("ne dit « oui » qu'après un « oui » à la question du volet", () => {
    const result = renderDocumentsDemarches({ demarcheDecouverte: undefined });
    expect(result.current.demarches.isAnswerOui).toBe(false);

    act(() => result.current.form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.NON));
    expect(result.current.demarches.isAnswerOui).toBe(false);

    act(() => result.current.form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI));
    expect(result.current.demarches.isAnswerOui).toBe(true);
  });

  it("donne un document par démarche validée du volet, avec les textes de son type", () => {
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    const salon = createDemarche("salon", TYPE_DEMARCHE.SALON);
    const { typeLabels, pieceDescriptions } = DEMARCHES_DECOUVERTE_TEXTS;

    const result = renderDocumentsDemarches({ demarches: [immersion, salon] });

    expect(result.current.demarches.documents).toEqual([
      {
        demarche: immersion,
        title: typeLabels[TYPE_DEMARCHE.IMMERSION],
        description: pieceDescriptions[TYPE_DEMARCHE.IMMERSION],
      },
      {
        demarche: salon,
        title: typeLabels[TYPE_DEMARCHE.SALON],
        description: pieceDescriptions[TYPE_DEMARCHE.SALON],
      },
    ]);
  });

  it("écrit les pièces dans la démarche de son volet, sans toucher aux autres", () => {
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    const salon = createDemarche("salon", TYPE_DEMARCHE.SALON);
    const result = renderDocumentsDemarches({
      demarches: [immersion, salon],
      hasCurrentDemarche: false,
    });

    act(() => result.current.demarches.changePieces(immersion.id, [ATTESTATION]));

    const { form } = result.current;
    expect(form.getValues(FUTUR_METIER_FIELD.DEMARCHES)).toEqual([
      { ...immersion, piecesJustificatives: [ATTESTATION] },
      salon,
    ]);
    // La saisie en cours, qui ne modifie pas cette démarche, garde ses propres pièces.
    expect(form.getValues(FUTUR_METIER_FIELD.PIECES_JUSTIFICATIVES)).toEqual([]);
    expect(result.current.demarches.documents[0]?.demarche.piecesJustificatives).toEqual([
      ATTESTATION,
    ]);
  });

  it("donne aussi les pièces à la saisie d'une démarche en cours de modification", () => {
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    const result = renderDocumentsDemarches({
      demarches: [immersion],
      currentDemarcheId: immersion.id,
      currentDemarche: {
        ...EMPTY_CURRENT_DEMARCHE,
        typeDemarche: immersion.typeDemarche,
        apportDemarche: "Saisie en cours de modification.",
      },
    });

    act(() => result.current.demarches.changePieces(immersion.id, [ATTESTATION]));

    const { form } = result.current;
    expect(form.getValues(FUTUR_METIER_FIELD.PIECES_JUSTIFICATIVES)).toEqual([ATTESTATION]);
    // Le reste de la saisie n'a pas bougé.
    expect(form.getValues(FUTUR_METIER_FIELD.APPORT_DEMARCHE)).toBe(
      "Saisie en cours de modification.",
    );
    expect(form.getValues(FUTUR_METIER_FIELD.CURRENT_DEMARCHE_ID)).toBe(immersion.id);
  });

  it("garde dans la saisie d'une démarche en cours de modification les pièces qu'elle n'a pas encore validées", () => {
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    const result = renderDocumentsDemarches({
      demarches: [immersion],
      currentDemarcheId: immersion.id,
      currentDemarche: {
        ...EMPTY_CURRENT_DEMARCHE,
        typeDemarche: immersion.typeDemarche,
        piecesJustificatives: [SAISIE],
      },
    });
    const { form } = result.current;

    act(() => result.current.demarches.changePieces(immersion.id, [ATTESTATION]));
    expect(form.getValues(FUTUR_METIER_FIELD.PIECES_JUSTIFICATIVES)).toEqual([SAISIE, ATTESTATION]);
    expect(form.getValues(FUTUR_METIER_FIELD.DEMARCHES)[0]?.piecesJustificatives).toEqual([
      ATTESTATION,
    ]);

    act(() => result.current.demarches.changePieces(immersion.id, []));
    expect(form.getValues(FUTUR_METIER_FIELD.PIECES_JUSTIFICATIVES)).toEqual([SAISIE]);
    expect(form.getValues(FUTUR_METIER_FIELD.DEMARCHES)[0]?.piecesJustificatives).toEqual([]);
  });

  it("retire le document d'une démarche supprimée, et ignore les pièces d'une démarche qui n'existe plus", () => {
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    const salon = createDemarche("salon", TYPE_DEMARCHE.SALON);
    const result = renderDocumentsDemarches({ demarches: [immersion, salon] });
    const { changePieces } = result.current.demarches;

    act(() => result.current.form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [salon]));
    expect(result.current.demarches.documents.map(({ demarche }) => demarche.id)).toEqual([
      salon.id,
    ]);

    act(() => changePieces(immersion.id, [ATTESTATION]));
    expect(result.current.form.getValues(FUTUR_METIER_FIELD.DEMARCHES)).toEqual([salon]);
  });
});
