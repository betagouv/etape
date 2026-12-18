// @vitest-environment jsdom
import type { Certification, OrganismeFormation } from "@etape/api-contract";
import { act, cleanup, renderHook } from "@testing-library/react";
import { addDays } from "date-fns";
import { afterEach, describe, expect, it } from "vitest";

import { ENTRY_MODE } from "../../domain/entry-mode";
import { formatFieldDate } from "../../domain/field-date";
import { FINANCEUR, STATUT_DEMANDE } from "../domain/financement";
import { MODALITE_FORMATION } from "../domain/modalite-formation";
import { FORMATION_FIELD, FORMATION_SECTION, type FormationFormData } from "../schema";
import { useFormationForm, type UseFormationFormResult } from "./use-formation-form";

afterEach(cleanup);

const CAP_BOULANGER: Certification = {
  numeroFiche: "RNCP12345",
  repertoire: "RNCP",
  intitule: "Boulanger",
  abrege: "CAP",
  niveau: 3,
  certificateurs: [{ siret: "11004301500012", nom: "Ministère de l’Éducation nationale" }],
};

const AFPA: OrganismeFormation = {
  numeroDeclarationActivite: "11930000093",
  siret: "82422814200108",
  denomination: "AFPA ACCÈS À L'EMPLOI",
  adresse: {
    libelle: "3 RUE FRANKLIN 93100 MONTREUIL",
    numeroVoie: null,
    voie: "3 RUE FRANKLIN",
    complement: null,
    codePostal: "93100",
    commune: "MONTREUIL",
    arrondissement: null,
    codeCommune: null,
    isEtranger: false,
    pays: null,
    codePays: null,
  },
  statutDiffusion: null,
  isQualiopiActionFormation: true,
};

/** Téléphone, e-mail et lieu remplis : il ne manque que l'organisme à sa section. */
const CONTACT_ORGANISME: Partial<FormationFormData> = {
  telephoneOrganismeFormation: "01 23 45 67 89",
  emailOrganismeFormation: "contact@afpa.fr",
  lieuFormation: "Montreuil",
};

/** Tout est rempli sauf le diplôme. */
const FILLED_WITHOUT_CERTIFICATION: Partial<FormationFormData> = {
  organismeFormation: AFPA,
  ...CONTACT_ORGANISME,
  intituleFormation: "CAP Boulanger en un an",
  dureeFormation: "800",
  heuresParSemaine: "35",
  dateDebutFormation: formatFieldDate(addDays(new Date(), 30)),
  dateFinFormation: formatFieldDate(addDays(new Date(), 365)),
  modalitesFormation: [MODALITE_FORMATION.PRESENTIEL],
  contenuFormation: "Technologie, pratique professionnelle, hygiène et sécurité.",
  motivationChoixFormation: "Deux organismes comparés ; celui-ci propose l’alternance.",
  apportFormation: "Elle couvre la pratique en fournil qui me manque.",
  fraisPedagogiques: "6000",
  financementResteACharge: "Épargne personnelle.",
};

type Form = UseFormationFormResult["form"];

function renderForm(): { current: UseFormationFormResult } {
  return renderHook(() => useFormationForm()).result;
}

function setValues(form: Form, values: Partial<FormationFormData>): void {
  act(() => {
    form.reset({ ...form.getValues(), ...values });
  });
}

async function submit(form: Form): Promise<void> {
  await act(async () => {
    await form.handleSubmit(() => undefined)();
  });
}

describe("useFormationForm", () => {
  it("demande huit champs pour la formation, quatre pour l'organisme, deux pour le choix et un pour le coût quand rien n'est saisi, comme la maquette", () => {
    const result = renderForm();

    expect(result.current.progress).toEqual({
      requiredFieldCount: 15,
      filledFieldCount: 0,
      remainingFieldCount: 15,
      errorCount: 0,
    });
    expect(result.current.sections).toEqual({
      [FORMATION_SECTION.FORMATION]: { remainingFieldCount: 8, errorCount: 0 },
      [FORMATION_SECTION.ORGANISME_FORMATION]: { remainingFieldCount: 4, errorCount: 0 },
      [FORMATION_SECTION.CHOIX]: { remainingFieldCount: 2, errorCount: 0 },
      [FORMATION_SECTION.COUT_FINANCEMENT]: { remainingFieldCount: 1, errorCount: 0 },
    });
    expect(result.current.voletErrors).toEqual([]);
  });

  it("ne laisse que le diplôme à choisir, puis plus rien une fois choisi", () => {
    const result = renderForm();

    setValues(result.current.form, FILLED_WITHOUT_CERTIFICATION);
    expect(result.current.progress.remainingFieldCount).toBe(1);

    setValues(result.current.form, { certificationVisee: CAP_BOULANGER });
    expect(result.current.progress.remainingFieldCount).toBe(0);
  });

  it("en saisie manuelle, ne compte que l'intitulé du diplôme, pas le code ni le niveau", () => {
    const result = renderForm();

    setValues(result.current.form, {
      ...FILLED_WITHOUT_CERTIFICATION,
      certificationViseeEntryMode: ENTRY_MODE.MANUAL,
      intituleCertificationVisee: "CAP Boulanger",
    });

    // Quatorze champs, plus les frais pédagogiques et le financement du reste à charge.
    expect(result.current.progress.requiredFieldCount).toBe(16);
    expect(result.current.progress.remainingFieldCount).toBe(0);
  });

  it("ne laisse que l'organisme à choisir dans sa section, puis plus rien une fois choisi", () => {
    const result = renderForm();

    setValues(result.current.form, CONTACT_ORGANISME);
    expect(result.current.sections[FORMATION_SECTION.ORGANISME_FORMATION]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });

    setValues(result.current.form, { organismeFormation: AFPA });
    expect(result.current.sections[FORMATION_SECTION.ORGANISME_FORMATION]).toEqual({
      remainingFieldCount: 0,
      errorCount: 0,
    });
  });

  it("ne laisse qu'un champ dans « Votre choix », puis plus rien une fois les deux remplis", () => {
    const result = renderForm();

    setValues(result.current.form, { motivationChoixFormation: "Deux organismes comparés." });
    expect(result.current.sections[FORMATION_SECTION.CHOIX]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });

    setValues(result.current.form, { apportFormation: "La pratique en fournil." });
    expect(result.current.sections[FORMATION_SECTION.CHOIX]).toEqual({
      remainingFieldCount: 0,
      errorCount: 0,
    });
  });

  it("en saisie manuelle de l'organisme, compte six champs, sans le NDA ni le domaine", () => {
    const result = renderForm();

    setValues(result.current.form, {
      ...CONTACT_ORGANISME,
      organismeFormationEntryMode: ENTRY_MODE.MANUAL,
      denominationOrganismeFormation: "AFPA",
      adresseOrganismeFormation: "3 rue Franklin, 93100 Montreuil",
    });

    expect(result.current.progress.requiredFieldCount).toBe(17);
    expect(result.current.sections[FORMATION_SECTION.ORGANISME_FORMATION]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });
  });

  it("demande le financement du reste à charge dès qu'un montant est saisi, et plus s'il est retiré", () => {
    const result = renderForm();

    setValues(result.current.form, { fraisPedagogiques: "6000" });
    expect(result.current.sections[FORMATION_SECTION.COUT_FINANCEMENT]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });
    expect(result.current.progress.requiredFieldCount).toBe(16);

    setValues(result.current.form, { financementResteACharge: "Épargne personnelle." });
    expect(result.current.sections[FORMATION_SECTION.COUT_FINANCEMENT]).toEqual({
      remainingFieldCount: 0,
      errorCount: 0,
    });

    setValues(result.current.form, { fraisPedagogiques: "" });
    expect(result.current.sections[FORMATION_SECTION.COUT_FINANCEMENT]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });
    expect(result.current.progress.requiredFieldCount).toBe(15);
  });

  it("compte les champs d'un financement tant que sa carte de saisie est ouverte (décision du 2026-12-16)", () => {
    const result = renderForm();

    setValues(result.current.form, { hasCurrentFinancement: true });
    expect(result.current.sections[FORMATION_SECTION.COUT_FINANCEMENT]).toEqual({
      remainingFieldCount: 4,
      errorCount: 0,
    });

    setValues(result.current.form, {
      currentFinancement: {
        financeur: FINANCEUR.AUTRE,
        precisionFinanceur: "Aide de ma commune",
        montantDemande: "400",
        statutDemande: STATUT_DEMANDE.EN_COURS,
      },
    });
    expect(result.current.sections[FORMATION_SECTION.COUT_FINANCEMENT]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });

    setValues(result.current.form, { hasCurrentFinancement: false });
    expect(result.current.sections[FORMATION_SECTION.COUT_FINANCEMENT]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });
  });

  it("compte des frais d'inscription faux parmi les erreurs de la section, bien qu'ils soient facultatifs", async () => {
    const result = renderForm();

    setValues(result.current.form, {
      fraisPedagogiques: "6000",
      fraisInscription: "150,50",
      financementResteACharge: "Épargne personnelle.",
    });
    await submit(result.current.form);

    expect(result.current.sections[FORMATION_SECTION.COUT_FINANCEMENT]).toEqual({
      remainingFieldCount: 0,
      errorCount: 1,
    });
    expect(result.current.voletErrors.map(({ fieldId }) => fieldId)).toContain("fraisInscription");
  });

  it("compte un NDA faux parmi les erreurs de la section, bien qu'il soit facultatif", async () => {
    const result = renderForm();

    setValues(result.current.form, {
      ...CONTACT_ORGANISME,
      organismeFormationEntryMode: ENTRY_MODE.MANUAL,
      denominationOrganismeFormation: "AFPA",
      adresseOrganismeFormation: "3 rue Franklin, 93100 Montreuil",
      siretOrganismeFormation: "824 228 142 00108",
      numeroDeclarationActivite: "119300",
    });
    await submit(result.current.form);

    expect(result.current.sections[FORMATION_SECTION.ORGANISME_FORMATION]).toEqual({
      remainingFieldCount: 0,
      errorCount: 1,
    });
    expect(result.current.voletErrors.map(({ fieldId }) => fieldId)).toContain(
      "numeroDeclarationActivite",
    );
  });

  it("vide à l'envoi le financement du reste à charge si les financements couvrent le coût, sans attendre la sortie d'un montant", async () => {
    const result = renderForm();
    setValues(result.current.form, {
      fraisPedagogiques: "6000",
      financements: [
        {
          id: "a",
          financeur: FINANCEUR.CPF,
          precisionFinanceur: "",
          montantDemande: "3600",
          statutDemande: STATUT_DEMANDE.EN_COURS,
        },
      ],
      financementResteACharge: "Épargne personnelle.",
    });
    // Comme une frappe suivie d'Entrée : le montant change sans que son champ soit quitté.
    setValues(result.current.form, { fraisPedagogiques: "2000" });

    await act(async () => {
      await result.current.handleSubmit(() => undefined)();
    });

    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe("");
  });

  it("garde à l'envoi le financement du reste à charge quand les frais sont vides", async () => {
    const result = renderForm();
    setValues(result.current.form, {
      fraisPedagogiques: "6000",
      financementResteACharge: "Épargne personnelle.",
    });
    setValues(result.current.form, { fraisPedagogiques: "" });

    await act(async () => {
      await result.current.handleSubmit(() => undefined)();
    });

    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );
  });

  it("garde à l'envoi le financement du reste à charge tant qu'il reste quelque chose à charge", async () => {
    const result = renderForm();
    setValues(result.current.form, {
      fraisPedagogiques: "6000",
      financementResteACharge: "Épargne personnelle.",
    });

    await act(async () => {
      await result.current.handleSubmit(() => undefined)();
    });

    expect(result.current.form.getValues(FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE)).toBe(
      "Épargne personnelle.",
    );
  });

  it("liste les erreurs du volet après un envoi, diplôme et organisme compris", async () => {
    const result = renderForm();

    await submit(result.current.form);

    expect(result.current.voletErrors.map(({ fieldId }) => fieldId)).toEqual([
      "intituleFormation",
      "certificationVisee",
      "dureeFormation",
      "heuresParSemaine",
      "dateDebutFormation",
      "dateFinFormation",
      "modalitesFormation",
      "contenuFormation",
      "organismeFormation",
      "telephoneOrganismeFormation",
      "emailOrganismeFormation",
      "lieuFormation",
      "motivationChoixFormation",
      "apportFormation",
      "fraisPedagogiques",
    ]);
  });
});
