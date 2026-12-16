// @vitest-environment jsdom
import type { ComponentProps, ReactNode } from "react";
import { act, cleanup, fireEvent, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Demarche } from "../../domain/demarche";
import { OUI_NON } from "../../domain/oui-non";
import { VOLET_ID, type VoletId } from "../../domain/volet-id";
import { TYPE_DEMARCHE, type TypeDemarche } from "../../futur-metier/domain/type-demarche";
import { FUTUR_METIER_FIELD } from "../../futur-metier/schema";
import { useDossierVolets } from "../../hooks/use-dossier-volets";
import { PROJET_FIELD } from "../../projet/schema";
import { DossierVoletsProvider } from "../../testing/dossier-volets-provider";
import { DEMARCHES_VOLET_TITLE, EMPTY_DEMARCHES_TEXT } from "../domain/document-demarche";
import { DocumentsDemarches } from "./documents-demarches";

interface VoletLinkProps extends ComponentProps<"a"> {
  voletId: VoletId;
}

// Le vrai lien a besoin du routeur.
vi.mock("../../components/volet-link", () => ({
  VoletLink: ({ voletId, ...props }: VoletLinkProps) => <a href={voletId} {...props} />,
}));

afterEach(cleanup);

interface DocumentsDemarchesUnderDossierProps {
  children: ReactNode;
}

function DocumentsDemarchesUnderDossier({ children }: DocumentsDemarchesUnderDossierProps) {
  return (
    <DossierVoletsProvider>
      {children}
      <DocumentsDemarches />
    </DossierVoletsProvider>
  );
}

/** Le composant sous les formulaires des volets, et ces formulaires pour y écrire. */
function renderDocumentsDemarches() {
  const { result } = renderHook(() => useDossierVolets(), {
    wrapper: DocumentsDemarchesUnderDossier,
  });
  return result;
}

const IMMERSION: Demarche<TypeDemarche> = {
  id: "immersion",
  typeDemarche: TYPE_DEMARCHE.IMMERSION,
  precisionTypeDemarche: "",
  apportDemarche: "J’ai découvert le métier.",
  piecesJustificatives: [],
};

const IMMERSION_TITLE = "Immersion en entreprise (stage d’observation, PMSMP)";
const COMPLETER_LABEL = "Compléter mes démarches";

describe("DocumentsDemarches", () => {
  it("montre le texte vide et le lien vers le volet qui a « oui » sans démarche validée", () => {
    const result = renderDocumentsDemarches();
    expect(screen.queryByRole("heading")).toBeNull();

    act(() => result.current.projet.form.setValue(PROJET_FIELD.DEMARCHE_CONSTRUCTION, OUI_NON.OUI));

    expect(screen.getByRole("heading").textContent).toBe(DEMARCHES_VOLET_TITLE[VOLET_ID.PROJET]);
    expect(screen.getByText(EMPTY_DEMARCHES_TEXT, { exact: false })).not.toBeNull();
    expect(screen.getByRole("link", { name: COMPLETER_LABEL }).getAttribute("href")).toBe(
      VOLET_ID.PROJET,
    );
  });

  it("montre le document d'une démarche validée à la place du texte vide", () => {
    const result = renderDocumentsDemarches();

    act(() => {
      const { form } = result.current.futurMetier;
      form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI);
      form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [IMMERSION]);
    });

    expect(screen.getByText(IMMERSION_TITLE)).not.toBeNull();
    expect(screen.queryByText(EMPTY_DEMARCHES_TEXT, { exact: false })).toBeNull();
    expect(screen.queryByRole("link", { name: COMPLETER_LABEL })).toBeNull();
  });

  it("écrit un fichier déposé dans la démarche de son volet", () => {
    const result = renderDocumentsDemarches();
    const { form } = result.current.futurMetier;
    act(() => {
      form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI);
      form.setValue(FUTUR_METIER_FIELD.DEMARCHES, [IMMERSION]);
    });
    const attestation = new File(["x"], "attestation.pdf");

    // Le sélecteur natif est masqué : il n'a ni rôle ni nom.
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error("Sélecteur de fichiers introuvable.");
    fireEvent.change(input, { target: { files: [attestation] } });

    const [demarche] = form.getValues(FUTUR_METIER_FIELD.DEMARCHES);
    expect(demarche?.piecesJustificatives.map(({ fichier }) => fichier)).toEqual([attestation]);
  });
});
