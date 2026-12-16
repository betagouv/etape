// @vitest-environment jsdom
import type { ReactNode } from "react";
import { act, cleanup, renderHook, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OUI_NON } from "../domain/oui-non";
import { FUTUR_METIER_FIELD } from "../futur-metier/schema";
import { useDossierVolets } from "../hooks/use-dossier-volets";
import { DossierVoletsProvider } from "../testing/dossier-volets-provider";
import { DocumentsForm } from "./documents-form";

// Le vrai lien a besoin du routeur.
vi.mock("../components/volet-link", () => import("../testing/volet-link"));

afterEach(cleanup);

interface DocumentsFormUnderDossierProps {
  children: ReactNode;
}

function DocumentsFormUnderDossier({ children }: DocumentsFormUnderDossierProps) {
  return (
    <DossierVoletsProvider>
      {children}
      <DocumentsForm formId="documents" onSubmitValid={() => undefined} />
    </DossierVoletsProvider>
  );
}

/** Le formulaire sous les formulaires des volets, et ces formulaires pour y écrire. */
function renderDocumentsForm() {
  const { result } = renderHook(() => useDossierVolets(), {
    wrapper: DocumentsFormUnderDossier,
  });
  return result;
}

function queryDemarchesTitle(): HTMLElement | null {
  return screen.queryByRole("heading", { name: "Justificatifs de vos démarches" });
}

describe("DocumentsForm", () => {
  it("ne montre la section des justificatifs des démarches qu'après un « oui »", () => {
    const result = renderDocumentsForm();
    const { form } = result.current.futurMetier;
    expect(queryDemarchesTitle()).toBeNull();

    act(() => form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI));
    expect(queryDemarchesTitle()).not.toBeNull();

    act(() => form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.NON));
    expect(queryDemarchesTitle()).toBeNull();
  });
});
