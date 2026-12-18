// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { UseEditableListResult } from "../../hooks/use-editable-list";
import {
  EMPTY_CURRENT_FINANCEMENT,
  FINANCEUR,
  STATUT_DEMANDE,
  type CurrentFinancement,
  type Financement,
} from "../domain/financement";
import type { FormationFormData } from "../schema";
import { useFinancements } from "./use-financements";
import { useFormationForm, type UseFormationFormResult } from "./use-formation-form";

afterEach(cleanup);

type Result = UseFormationFormResult & UseEditableListResult<Financement>;

const onFinancementsChange = vi.fn();

afterEach(() => onFinancementsChange.mockClear());

/** Le formulaire du volet et ses financements, rempli de `values`. */
function renderFinancements(values: Partial<FormationFormData> = {}): { current: Result } {
  const { result } = renderHook(() => {
    const volet = useFormationForm();
    return { ...volet, ...useFinancements(volet.form, onFinancementsChange) };
  });
  act(() => {
    const { form } = result.current;
    form.reset({ ...form.getValues(), ...values });
  });
  return result;
}

const CPF: CurrentFinancement = {
  financeur: FINANCEUR.CPF,
  precisionFinanceur: "",
  montantDemande: "400",
  statutDemande: STATUT_DEMANDE.EN_COURS,
};

const FRANCE_TRAVAIL: Financement = {
  id: "a",
  financeur: FINANCEUR.FRANCE_TRAVAIL,
  precisionFinanceur: "",
  montantDemande: "3200",
  statutDemande: STATUT_DEMANDE.ACCORDEE,
};

// Le comportement de la liste est testé avec `useEditableList` ; ici, ce qui la relie au volet.
describe("useFinancements", () => {
  it("s'ouvre sans question : la liste est affichée, carte de saisie fermée, annulable une fois ouverte", () => {
    const result = renderFinancements();

    expect(result.current.isAnswerOui).toBe(true);
    expect(result.current.current.isOpen).toBe(false);

    act(() => result.current.list.add());

    expect(result.current.current.isOpen).toBe(true);
    expect(result.current.current.canCancel).toBe(true);
  });

  it("signale les champs du financement avec les messages du volet, sans toucher à ses autres champs", async () => {
    const result = renderFinancements({
      hasCurrentFinancement: true,
      currentFinancement: {
        ...EMPTY_CURRENT_FINANCEMENT,
        financeur: FINANCEUR.AUTRE,
        montantDemande: "400,50",
      },
    });

    await act(() => result.current.current.validate());

    const { errors } = result.current.form.formState;
    expect(errors.currentFinancement?.precisionFinanceur?.message).toBe(
      "Veuillez préciser le financeur.",
    );
    expect(errors.currentFinancement?.montantDemande?.message).toBe(
      "Indiquez un montant en euros, sans centimes, par exemple 6000.",
    );
    expect(errors.currentFinancement?.statutDemande?.message).toBe(
      "Veuillez indiquer où en est votre demande.",
    );
    expect(errors.fraisPedagogiques).toBeUndefined();
    expect(result.current.form.getValues().financements).toEqual([]);
    expect(onFinancementsChange).not.toHaveBeenCalled();
  });

  it("écrit le financement validé dans le volet, vide la saisie et prévient la section", async () => {
    const result = renderFinancements({ hasCurrentFinancement: true, currentFinancement: CPF });

    await act(() => result.current.current.validate());

    const values = result.current.form.getValues();
    expect(values.financements).toHaveLength(1);
    expect(values.financements[0]).toMatchObject(CPF);
    expect(values).toMatchObject({ hasCurrentFinancement: false, currentFinancementId: null });
    expect(values.currentFinancement).toEqual(EMPTY_CURRENT_FINANCEMENT);
    expect(result.current.announcement).toBe("Financement 1 enregistré.");
    expect(onFinancementsChange).toHaveBeenCalledTimes(1);
  });

  it("ne compte plus les champs du financement une fois validé, et les recompte au suivant", async () => {
    const result = renderFinancements({ hasCurrentFinancement: true, currentFinancement: CPF });
    const countFields = (): number => result.current.progress.requiredFieldCount;
    const openCount = countFields();

    await act(() => result.current.current.validate());
    expect(countFields()).toBe(openCount - 3);

    act(() => result.current.list.add());
    expect(countFields()).toBe(openCount);
  });

  it("rouvre un financement validé pour le modifier, et le remet à sa place", async () => {
    const result = renderFinancements({ financements: [FRANCE_TRAVAIL] });

    act(() => result.current.list.edit(FRANCE_TRAVAIL));
    expect(result.current.form.getValues()).toMatchObject({
      hasCurrentFinancement: true,
      currentFinancementId: FRANCE_TRAVAIL.id,
      currentFinancement: { montantDemande: "3200" },
    });

    act(() => result.current.form.setValue("currentFinancement.montantDemande", "3000"));
    await act(() => result.current.current.validate());

    expect(result.current.form.getValues().financements).toEqual([
      { ...FRANCE_TRAVAIL, montantDemande: "3000" },
    ]);
    expect(result.current.announcement).toBe("Financement 1 modifié.");
    expect(onFinancementsChange).toHaveBeenCalledTimes(1);
  });

  it("supprime un financement après confirmation, sans rouvrir de saisie", () => {
    const result = renderFinancements({ financements: [FRANCE_TRAVAIL] });

    act(() => result.current.removalDialog.requestRemoval(FRANCE_TRAVAIL));
    expect(result.current.form.getValues().financements).toHaveLength(1);

    act(() => result.current.removalDialog.confirmRemoval());

    expect(result.current.form.getValues()).toMatchObject({
      financements: [],
      hasCurrentFinancement: false,
    });
    expect(result.current.announcement).toBe("Financement 1 supprimé.");
    expect(onFinancementsChange).toHaveBeenCalledTimes(1);
  });
});
