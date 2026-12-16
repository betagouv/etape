// @vitest-environment jsdom
import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { OUI_NON } from "../domain/oui-non";
import { FUTUR_METIER_FIELD } from "../futur-metier/schema";
import { renderUnderDossier } from "../testing/render-under-dossier";
import { DocumentsForm } from "./documents-form";

// Le vrai lien a besoin du routeur.
vi.mock("../components/volet-link", () => import("../testing/volet-link"));

afterEach(cleanup);

function queryDemarchesTitle(): HTMLElement | null {
  return screen.queryByRole("heading", { name: "Justificatifs de vos démarches" });
}

describe("DocumentsForm", () => {
  it("ne montre la section des justificatifs des démarches qu'après un « oui »", () => {
    const result = renderUnderDossier(
      <DocumentsForm formId="documents" onSubmitValid={() => undefined} />,
    );
    const { form } = result.current.futurMetier;
    expect(queryDemarchesTitle()).toBeNull();

    act(() => form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI));
    expect(queryDemarchesTitle()).not.toBeNull();

    act(() => form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.NON));
    expect(queryDemarchesTitle()).toBeNull();
  });
});
