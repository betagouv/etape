// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import type { UseFormReturn } from "react-hook-form";
import { afterEach, describe, expect, it } from "vitest";

import {
  FINANCEUR,
  STATUT_DEMANDE,
  type CurrentFinancement,
  type Financement,
} from "../domain/financement";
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

const CPF: Financement = {
  id: "a",
  financeur: FINANCEUR.CPF,
  precisionFinanceur: "",
  montantDemande: "3600",
  statutDemande: STATUT_DEMANDE.NON_ENVOYEE,
};

const FRANCE_TRAVAIL: CurrentFinancement = {
  financeur: FINANCEUR.FRANCE_TRAVAIL,
  precisionFinanceur: "",
  montantDemande: "2400",
  statutDemande: STATUT_DEMANDE.EN_COURS,
};

/** Coût 6000 €, CPF 3600 € validé : il reste 2400 € à charge, financés par l'épargne. */
function renderWithResteACharge(): { current: Rendered } {
  const result = renderCoutFinancement();
  act(() => {
    const { form } = result.current;
    form.reset({
      ...form.getValues(),
      fraisPedagogiques: "6000",
      financements: [CPF],
      financementResteACharge: "Épargne personnelle.",
    });
  });
  return result;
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

  it("le garde quand on quitte des frais vidés ou à 0 pour les corriger, et le montre à nouveau ensuite", () => {
    const result = renderCoutFinancement();
    setValues(result, {
      fraisPedagogiques: "6000",
      financementResteACharge: "Épargne personnelle.",
    });

    setValues(result, { fraisPedagogiques: "" });
    act(() => result.current.syncFinancementResteACharge());
    expect(result.current.hasResteACharge).toBe(false);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );

    setValues(result, { fraisPedagogiques: "0" });
    act(() => result.current.syncFinancementResteACharge());
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );

    setValues(result, { fraisPedagogiques: "7000" });
    act(() => result.current.syncFinancementResteACharge());
    expect(result.current.hasResteACharge).toBe(true);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );
  });

  it("le vide à la sortie du champ quand les frais saisis passent sous les financements validés", () => {
    const result = renderWithResteACharge();

    setValues(result, { fraisPedagogiques: "2000" });
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );

    act(() => result.current.syncFinancementResteACharge());
    expect(result.current.hasResteACharge).toBe(false);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe("");
  });

  it("ne le vide pas quand une faute de frappe rend les frais illisibles, et le montre à nouveau une fois corrigée", () => {
    const result = renderCoutFinancement();
    setValues(result, {
      fraisPedagogiques: "6000",
      financementResteACharge: "Épargne personnelle.",
    });

    setValues(result, { fraisPedagogiques: "6000,50" });
    act(() => result.current.syncFinancementResteACharge());
    expect(result.current.hasResteACharge).toBe(false);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );

    setValues(result, { fraisPedagogiques: "6000" });
    act(() => result.current.syncFinancementResteACharge());
    expect(result.current.hasResteACharge).toBe(true);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );
  });

  it("retire du reste à charge les financements validés, quel que soit leur statut", () => {
    const result = renderWithResteACharge();

    expect(result.current.recapitulatif).toEqual({
      coutTotalFormation: 6000,
      totalFinancements: 3600,
      resteACharge: 2400,
    });
    expect(result.current.hasResteACharge).toBe(true);
  });

  it("ne compte pas le financement en cours de saisie avant sa validation", async () => {
    const result = renderWithResteACharge();

    act(() => result.current.financements.list.add());
    act(() => result.current.form.setValue(FORMATION_FIELD.CURRENT_FINANCEMENT, FRANCE_TRAVAIL));
    expect(result.current.recapitulatif.totalFinancements).toBe(3600);

    await act(() => result.current.financements.current.validate());
    expect(result.current.recapitulatif).toEqual({
      coutTotalFormation: 6000,
      totalFinancements: 6000,
      resteACharge: 0,
    });
  });

  it("vide le financement du reste à charge quand un financement validé ramène le reste à 0 €", async () => {
    const result = renderWithResteACharge();

    act(() => result.current.financements.list.add());
    act(() => result.current.form.setValue(FORMATION_FIELD.CURRENT_FINANCEMENT, FRANCE_TRAVAIL));
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );

    await act(() => result.current.financements.current.validate());

    expect(result.current.hasResteACharge).toBe(false);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe("");
  });

  it("garde le dernier montant validé pendant la modification d'un financement", async () => {
    const result = renderWithResteACharge();

    act(() => result.current.financements.list.edit(CPF));
    act(() => result.current.form.setValue(FORMATION_FIELD.MONTANT_DEMANDE, "6000"));
    expect(result.current.recapitulatif.totalFinancements).toBe(3600);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );

    act(() => result.current.financements.current.cancel());
    expect(result.current.recapitulatif.totalFinancements).toBe(3600);

    act(() => result.current.financements.list.edit(CPF));
    act(() => result.current.form.setValue(FORMATION_FIELD.MONTANT_DEMANDE, "6000"));
    await act(() => result.current.financements.current.validate());
    expect(result.current.recapitulatif.totalFinancements).toBe(6000);
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe("");
  });

  it("rend le reste à charge quand un financement est supprimé, sans rien vider", () => {
    const result = renderWithResteACharge();

    act(() => result.current.financements.removalDialog.requestRemoval(CPF));
    act(() => result.current.financements.removalDialog.confirmRemoval());

    expect(result.current.recapitulatif).toEqual({
      coutTotalFormation: 6000,
      totalFinancements: 0,
      resteACharge: 6000,
    });
    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );
  });

  it("retire l'erreur du champ masqué, même quand son texte est gardé", async () => {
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
