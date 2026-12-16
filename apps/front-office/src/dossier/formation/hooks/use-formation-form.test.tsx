// @vitest-environment jsdom
import type { Certification, OrganismeFormation } from "@etape/api-contract";
import { act, cleanup, renderHook } from "@testing-library/react";
import { addDays } from "date-fns";
import { afterEach, describe, expect, it } from "vitest";

import { ENTRY_MODE } from "../../domain/entry-mode";
import { formatFieldDate } from "../../domain/field-date";
import { MODALITE_FORMATION } from "../domain/modalite-formation";
import { FORMATION_SECTION, type FormationFormData } from "../schema";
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
  it("demande huit champs pour la formation, quatre pour l'organisme et deux pour le choix quand rien n'est saisi, comme la maquette", () => {
    const result = renderForm();

    expect(result.current.progress).toEqual({
      requiredFieldCount: 14,
      filledFieldCount: 0,
      remainingFieldCount: 14,
      errorCount: 0,
    });
    expect(result.current.sections).toEqual({
      [FORMATION_SECTION.FORMATION]: { remainingFieldCount: 8, errorCount: 0 },
      [FORMATION_SECTION.ORGANISME_FORMATION]: { remainingFieldCount: 4, errorCount: 0 },
      [FORMATION_SECTION.CHOIX]: { remainingFieldCount: 2, errorCount: 0 },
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

    expect(result.current.progress.requiredFieldCount).toBe(14);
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

    expect(result.current.progress.requiredFieldCount).toBe(16);
    expect(result.current.sections[FORMATION_SECTION.ORGANISME_FORMATION]).toEqual({
      remainingFieldCount: 1,
      errorCount: 0,
    });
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
    ]);
  });
});
