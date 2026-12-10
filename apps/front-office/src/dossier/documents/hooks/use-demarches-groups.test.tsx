// @vitest-environment jsdom
import type { ReactNode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { DossierVoletsContext } from "../../dossier-volets-context";
import type { Demarche } from "../../domain/demarche";
import { OUI_NON } from "../../domain/oui-non";
import { VOLET_ID } from "../../domain/volet-id";
import { TYPE_DEMARCHE, type TypeDemarche } from "../../futur-metier/domain/type-demarche";
import { FUTUR_METIER_FIELD } from "../../futur-metier/schema";
import { useDossierVolets } from "../../hooks/use-dossier-volets";
import { useDossierVoletsValue } from "../../hooks/use-dossier-volets-value";
import { PROJET_FIELD } from "../../projet/schema";
import { DEMARCHES_DISPLAY } from "../domain/document-demarche";
import { useDemarchesGroups } from "./use-demarches-groups";

afterEach(cleanup);

interface DossierVoletsProviderProps {
  children: ReactNode;
}

/** Les formulaires des volets, mis en contexte comme le fait `DossierScreen`. */
function DossierVoletsProvider({ children }: DossierVoletsProviderProps) {
  return <DossierVoletsContext value={useDossierVoletsValue()}>{children}</DossierVoletsContext>;
}

function renderGroups() {
  const { result } = renderHook(
    () => ({ groups: useDemarchesGroups(), volets: useDossierVolets() }),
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

describe("useDemarchesGroups", () => {
  it("ne montre aucun groupe tant qu'aucun volet n'a « oui »", () => {
    const result = renderGroups();

    expect(result.current.groups).toEqual([]);

    act(() =>
      result.current.volets.projet.form.setValue(PROJET_FIELD.DEMARCHE_CONSTRUCTION, OUI_NON.NON),
    );
    expect(result.current.groups).toEqual([]);
  });

  it("montre le texte vide du volet qui a « oui » sans démarche validée, et rien de l'autre", () => {
    const result = renderGroups();

    act(() =>
      result.current.volets.projet.form.setValue(PROJET_FIELD.DEMARCHE_CONSTRUCTION, OUI_NON.OUI),
    );

    expect(result.current.groups).toMatchObject([
      { voletId: VOLET_ID.PROJET, display: DEMARCHES_DISPLAY.EMPTY, documents: [] },
    ]);
  });

  it("montre un document par démarche validée, futur métier d'abord, avec le titre et la description de son type", () => {
    const result = renderGroups();
    const immersion = createDemarche("immersion", TYPE_DEMARCHE.IMMERSION);

    act(() => {
      const { form } = result.current.volets.futurMetier;
      form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI);
      form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [immersion]);
      result.current.volets.projet.form.setValue(PROJET_FIELD.DEMARCHE_CONSTRUCTION, OUI_NON.OUI);
    });

    const [futurMetier, projet] = result.current.groups;
    expect(futurMetier).toMatchObject({
      voletId: VOLET_ID.FUTUR_METIER,
      display: DEMARCHES_DISPLAY.DOCUMENTS,
      documents: [
        {
          demarche: immersion,
          title: "Immersion en entreprise (stage d’observation, PMSMP)",
          description:
            "Une synthèse de votre expérience, la convention de stage ou de PMSMP, une attestation de l’entreprise d’accueil, etc.",
        },
      ],
    });
    expect(projet).toMatchObject({ voletId: VOLET_ID.PROJET, display: DEMARCHES_DISPLAY.EMPTY });
  });
});
