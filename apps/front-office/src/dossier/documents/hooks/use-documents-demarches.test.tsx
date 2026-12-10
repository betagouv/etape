// @vitest-environment jsdom
import type { ReactNode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DossierVoletsContext } from "../../dossier-volets-context";
import type { Demarche } from "../../domain/demarche";
import { OUI_NON } from "../../domain/oui-non";
import type { PieceJustificative } from "../../domain/piece-justificative";
import {
  TYPE_DEMARCHE,
  TYPE_DEMARCHE_LABEL,
  TYPE_DEMARCHE_PIECES_DESCRIPTION,
  type TypeDemarche,
} from "../../futur-metier/domain/type-demarche";
import { createDemarchesDecouverteBinding } from "../../futur-metier/hooks/use-demarches-decouverte";
import { FUTUR_METIER_FIELD } from "../../futur-metier/schema";
import { useDossierVolets } from "../../hooks/use-dossier-volets";
import { useDossierVoletsValue } from "../../hooks/use-dossier-volets-value";
import type { DemarchesTexts } from "../domain/document-demarche";
import { useDocumentsDemarches } from "./use-documents-demarches";

afterEach(cleanup);

interface DossierVoletsProviderProps {
  children: ReactNode;
}

/** Les formulaires des volets, mis en contexte comme le fait `DossierScreen`. */
function DossierVoletsProvider({ children }: DossierVoletsProviderProps) {
  return <DossierVoletsContext value={useDossierVoletsValue()}>{children}</DossierVoletsContext>;
}

const TEXTS: DemarchesTexts<TypeDemarche> = {
  typeLabels: TYPE_DEMARCHE_LABEL,
  pieceDescriptions: TYPE_DEMARCHE_PIECES_DESCRIPTION,
};

/** Le hook sur le formulaire « Mon futur métier », et ce formulaire. */
function renderDocumentsDemarches() {
  const { result } = renderHook(
    () => {
      const { form } = useDossierVolets().futurMetier;
      const demarches = useDocumentsDemarches(form, createDemarchesDecouverteBinding(form), TEXTS);
      return { form, demarches };
    },
    { wrapper: DossierVoletsProvider },
  );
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
  it("écrit les pièces dans la démarche de son volet, sans toucher aux autres", () => {
    const result = renderDocumentsDemarches();
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    const salon = createDemarche("salon", TYPE_DEMARCHE.SALON);
    act(() => {
      const { form } = result.current;
      form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI);
      form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [immersion, salon]);
      form.setValue(FUTUR_METIER_FIELD.HAS_CURRENT_DEMARCHE, false);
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
    const result = renderDocumentsDemarches();
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    act(() => {
      const { form } = result.current;
      form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI);
      form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [immersion]);
      form.setValue(FUTUR_METIER_FIELD.CURRENT_DEMARCHE_ID, immersion.id);
      form.setValue(FUTUR_METIER_FIELD.TYPE_DEMARCHE, immersion.typeDemarche);
      form.setValue(FUTUR_METIER_FIELD.APPORT_DEMARCHE, "Saisie en cours de modification.");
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
    const result = renderDocumentsDemarches();
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    act(() => {
      const { form } = result.current;
      form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI);
      form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [immersion]);
      form.setValue(FUTUR_METIER_FIELD.CURRENT_DEMARCHE_ID, immersion.id);
      form.setValue(FUTUR_METIER_FIELD.TYPE_DEMARCHE, immersion.typeDemarche);
      form.setValue(FUTUR_METIER_FIELD.PIECES_JUSTIFICATIVES, [SAISIE]);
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
    const result = renderDocumentsDemarches();
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);
    const salon = createDemarche("salon", TYPE_DEMARCHE.SALON);
    act(() => {
      const { form } = result.current;
      form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI);
      form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [immersion, salon]);
    });
    const { changePieces } = result.current.demarches;

    act(() => result.current.form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [salon]));
    expect(result.current.demarches.documents.map(({ demarche }) => demarche.id)).toEqual([
      salon.id,
    ]);

    act(() => changePieces(immersion.id, [ATTESTATION]));
    expect(result.current.form.getValues(FUTUR_METIER_FIELD.DEMARCHES)).toEqual([salon]);
  });
});
