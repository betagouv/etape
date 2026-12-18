import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type UseFormHandleSubmit, type UseFormReturn } from "react-hook-form";

import { ENTRY_MODE } from "../../domain/entry-mode";
import type { SectionProgress } from "../../domain/statut-volet";
import { VOLET_ID } from "../../domain/volet-id";
import { computeSectionProgress } from "../../domain/volet-progress";
import { useVoletProgress, type UseVoletProgressResult } from "../../hooks/use-volet-progress";
import { VOLET_FORM_OPTIONS } from "../../volet-form-options";
import { createFinancementsValues } from "../domain/financement";
import { findSectionFields, findSectionValidatedFields } from "../domain/section-fields";
import {
  FORMATION_FIELD_LABEL,
  FORMATION_SECTION,
  formationSchema,
  type FormationFormData,
  type FormationSection,
} from "../schema";
import { syncFinancementResteACharge } from "../sync-financement-reste-a-charge";

/** Ce que renvoie `useFormationForm` : le formulaire et ce qui s'en déduit pour l'écran. */
export interface UseFormationFormResult extends Omit<
  UseVoletProgressResult<FormationSection>,
  "requiredFields"
> {
  form: UseFormReturn<FormationFormData>;
  /** Pour le `onSubmit` du formulaire, à la place de `form.handleSubmit`. */
  handleSubmit: UseFormHandleSubmit<FormationFormData>;
  sections: Record<FormationSection, SectionProgress>;
}

/**
 * Le formulaire « Ma formation » et ce qui s'en déduit pendant le rendu. Le calendrier, le
 * programme et le devis n'y sont pas : ce sont des documents, portés par le formulaire de
 * « Mes documents ».
 */
export function useFormationForm(): UseFormationFormResult {
  const form = useForm<FormationFormData>({
    ...VOLET_FORM_OPTIONS,
    resolver: zodResolver(formationSchema),
    defaultValues: {
      intituleFormation: "",
      certificationViseeEntryMode: ENTRY_MODE.SEARCH,
      certificationVisee: null,
      intituleCertificationVisee: "",
      numeroFiche: "",
      niveauCertification: undefined,
      dureeFormation: "",
      heuresParSemaine: "",
      dateDebutFormation: "",
      dateFinFormation: "",
      modalitesFormation: [],
      contenuFormation: "",
      organismeFormationEntryMode: ENTRY_MODE.SEARCH,
      organismeFormation: null,
      denominationOrganismeFormation: "",
      adresseOrganismeFormation: "",
      siretOrganismeFormation: "",
      numeroDeclarationActivite: "",
      domaineFormation: "",
      telephoneOrganismeFormation: "",
      emailOrganismeFormation: "",
      lieuFormation: "",
      motivationChoixFormation: "",
      apportFormation: "",
      fraisPedagogiques: "",
      fraisInscription: "",
      ...createFinancementsValues(),
      financementResteACharge: "",
      autresFrais: "",
    },
  });

  const { errors } = form.formState;
  const { requiredFields, ...voletProgress } = useVoletProgress(
    form,
    errors,
    VOLET_ID.FORMATION,
    FORMATION_FIELD_LABEL,
    findSectionFields,
    findSectionValidatedFields,
  );

  // Un littéral plutôt qu'un `Object.fromEntries` casté : une section ajoutée sans compteur ne compile pas.
  const sections: Record<FormationSection, SectionProgress> = {
    [FORMATION_SECTION.FORMATION]: computeSectionProgress(
      requiredFields,
      FORMATION_SECTION.FORMATION,
      errors,
    ),
    [FORMATION_SECTION.ORGANISME_FORMATION]: computeSectionProgress(
      requiredFields,
      FORMATION_SECTION.ORGANISME_FORMATION,
      errors,
    ),
    [FORMATION_SECTION.CHOIX]: computeSectionProgress(
      requiredFields,
      FORMATION_SECTION.CHOIX,
      errors,
    ),
    [FORMATION_SECTION.COUT_FINANCEMENT]: computeSectionProgress(
      requiredFields,
      FORMATION_SECTION.COUT_FINANCEMENT,
      errors,
    ),
  };

  // Entrée ou « Étape suivante » envoient sans quitter le montant en cours de saisie : sa sortie n'a encore rien vidé.
  const handleSubmit: UseFormHandleSubmit<FormationFormData> = (onValid, onInvalid) => (event) => {
    syncFinancementResteACharge(form);
    return form.handleSubmit(onValid, onInvalid)(event);
  };

  return {
    form,
    handleSubmit,
    ...voletProgress,
    sections,
  };
}
