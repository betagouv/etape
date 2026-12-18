// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import type { UseFormReturn } from "react-hook-form";
import { afterEach, describe, expect, it } from "vitest";

import { FORMATION_FIELD, type FormationFormData } from "../schema";
import { useCoutFinancement, type UseCoutFinancementResult } from "./use-cout-financement";
import { useFormationForm } from "./use-formation-form";

afterEach(cleanup);

interface Rendered extends UseCoutFinancementResult {
  form: UseFormReturn<FormationFormData>;
}

function renderCoutFinancement(): { current: Rendered } {
  return renderHook((): Rendered => {
    const { form } = useFormationForm();
    return { form, ...useCoutFinancement(form) };
  }).result;
}

/** Les champs que ces tests remplissent, tous saisis en texte. */
type Values = Partial<
  Pick<FormationFormData, "fraisPedagogiques" | "fraisInscription" | "financementResteACharge">
>;

/** Écrit comme une saisie, champ par champ : un `reset` effacerait les erreurs en place. */
function setValues(result: { current: Rendered }, values: Values): void {
  const { form } = result.current;
  act(() => {
    if (values.fraisPedagogiques !== undefined)
      form.setValue(FORMATION_FIELD.FRAIS_PEDAGOGIQUES, values.fraisPedagogiques);
    if (values.fraisInscription !== undefined)
      form.setValue(FORMATION_FIELD.FRAIS_INSCRIPTION, values.fraisInscription);
    if (values.financementResteACharge !== undefined)
      form.setValue(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE, values.financementResteACharge);
  });
}

describe("useCoutFinancement", () => {
  it("affiche 0 € partout et masque le financement du reste à charge tant que rien n'est saisi", () => {
    const result = renderCoutFinancement();

    expect(result.current.recapitulatif).toEqual({
      coutTotalFormation: 0,
      totalFinancements: 0,
      resteACharge: 0,
    });
    expect(result.current.hasResteACharge).toBe(false);
  });

  it("recalcule le récapitulatif pendant la saisie des frais", () => {
    const result = renderCoutFinancement();

    setValues(result, { fraisPedagogiques: "6000" });
    expect(result.current.recapitulatif).toEqual({
      coutTotalFormation: 6000,
      totalFinancements: 0,
      resteACharge: 6000,
    });
    expect(result.current.hasResteACharge).toBe(true);

    setValues(result, { fraisInscription: "150" });
    expect(result.current.recapitulatif.coutTotalFormation).toBe(6150);
    expect(result.current.recapitulatif.resteACharge).toBe(6150);
  });

  it("garde le financement du reste à charge tant qu'il reste quelque chose à charge", () => {
    const result = renderCoutFinancement();
    setValues(result, {
      fraisPedagogiques: "6000",
      financementResteACharge: "Épargne personnelle.",
    });

    act(() => result.current.syncFinancementResteACharge());

    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );
  });

  it("le garde pendant la frappe, et le vide à la sortie du champ s'il ne reste rien à charge", () => {
    const result = renderCoutFinancement();
    setValues(result, {
      fraisPedagogiques: "6000",
      financementResteACharge: "Épargne personnelle.",
    });

    setValues(result, { fraisPedagogiques: "" });
    expect(result.current.hasResteACharge).toBe(false);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );

    act(() => result.current.syncFinancementResteACharge());
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe("");

    setValues(result, { fraisPedagogiques: "7000" });
    expect(result.current.hasResteACharge).toBe(true);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe("");
  });

  it("retire aussi l'erreur du champ vidé", async () => {
    const result = renderCoutFinancement();
    setValues(result, { fraisPedagogiques: "6000" });
    await act(async () => {
      await result.current.form.trigger(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE);
    });
    expect(
      result.current.form.getFieldState(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE).invalid,
    ).toBe(true);

    setValues(result, { fraisPedagogiques: "" });
    act(() => result.current.syncFinancementResteACharge());

    expect(
      result.current.form.getFieldState(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE).invalid,
    ).toBe(false);
  });
});
