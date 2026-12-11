// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { OUI_NON } from "../../domain/oui-non";
import { FUTUR_METIER_FIELD } from "../../futur-metier/schema";
import { useDossierVolets } from "../../hooks/use-dossier-volets";
import { PROJET_FIELD } from "../../projet/schema";
import { DossierVoletsProvider } from "../../testing/dossier-volets-provider";
import { useHasDemarchesGroups } from "./use-has-demarches-groups";

afterEach(cleanup);

function renderHasDemarchesGroups() {
  const { result } = renderHook(
    () => ({ hasDemarchesGroups: useHasDemarchesGroups(), volets: useDossierVolets() }),
    { wrapper: DossierVoletsProvider },
  );
  return result;
}

describe("useHasDemarchesGroups", () => {
  it("est faux sans réponse, et après un « non »", () => {
    const result = renderHasDemarchesGroups();

    expect(result.current.hasDemarchesGroups).toBe(false);

    act(() =>
      result.current.volets.projet.form.setValue(PROJET_FIELD.DEMARCHE_CONSTRUCTION, OUI_NON.NON),
    );
    expect(result.current.hasDemarchesGroups).toBe(false);
  });

  it("est vrai dès qu'un des deux volets a « oui », et le reste tant qu'il en reste un", () => {
    const result = renderHasDemarchesGroups();
    const { futurMetier, projet } = result.current.volets;

    act(() => projet.form.setValue(PROJET_FIELD.DEMARCHE_CONSTRUCTION, OUI_NON.OUI));
    expect(result.current.hasDemarchesGroups).toBe(true);

    act(() => futurMetier.form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.OUI));
    act(() => projet.form.setValue(PROJET_FIELD.DEMARCHE_CONSTRUCTION, OUI_NON.NON));
    expect(result.current.hasDemarchesGroups).toBe(true);

    act(() => futurMetier.form.setValue(FUTUR_METIER_FIELD.DEMARCHE_DECOUVERTE, OUI_NON.NON));
    expect(result.current.hasDemarchesGroups).toBe(false);
  });
});
