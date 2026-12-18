import type { EntryMode } from "../../domain/entry-mode";
import {
  CERTIFICATION_VISEE_FIELDS,
  FORMATION_SECTION,
  ORGANISME_FORMATION_FIELDS,
  REQUIRED_CERTIFICATION_VISEE_FIELDS,
  REQUIRED_ORGANISME_FORMATION_FIELDS,
  REQUIRED_RESTE_A_CHARGE_FIELDS,
  type FormationFieldName,
  type FormationSection,
} from "../schema";
import { findOpenFinancementFields, type OpenFinancement } from "./financement";
import { computeRecapitulatif, hasResteACharge, type RecapitulatifValues } from "./recapitulatif";

const INTITULE_FORMATION_FIELD: FormationFieldName = "intituleFormation";

/** Exigés après le diplôme, dans l'ordre de la page ; le calendrier et le programme sont des documents. */
const FORMATION_FIELDS: readonly FormationFieldName[] = [
  "dureeFormation",
  "heuresParSemaine",
  "dateDebutFormation",
  "dateFinFormation",
  "modalitesFormation",
  "contenuFormation",
];

/** Exigés après l'organisme, dans l'ordre de la page. */
const CONTACT_ORGANISME_FORMATION_FIELDS: readonly FormationFieldName[] = [
  "telephoneOrganismeFormation",
  "emailOrganismeFormation",
  "lieuFormation",
];

/** Exigés dans « Votre choix », dans l'ordre de la page. */
const CHOIX_FIELDS: readonly FormationFieldName[] = ["motivationChoixFormation", "apportFormation"];

const FRAIS_PEDAGOGIQUES_FIELD: FormationFieldName = "fraisPedagogiques";
const FRAIS_INSCRIPTION_FIELD: FormationFieldName = "fraisInscription";
const AUTRES_FRAIS_FIELD: FormationFieldName = "autresFrais";

/**
 * Ce qui décide des champs des sections : les modes de saisie du diplôme et de l'organisme, le
 * financement en cours de saisie et les montants dont dépend le reste à charge.
 */
export interface SectionFieldsAnswers extends RecapitulatifValues, OpenFinancement {
  certificationViseeEntryMode: EntryMode;
  organismeFormationEntryMode: EntryMode;
}

/** Le financement du reste à charge n'est demandé que s'il reste quelque chose à charge (maquette 13). */
function findResteAChargeFields(answers: SectionFieldsAnswers): readonly FormationFieldName[] {
  return hasResteACharge(computeRecapitulatif(answers)) ? REQUIRED_RESTE_A_CHARGE_FIELDS : [];
}

/**
 * « La formation » : l'intitulé, un champ pour le diplôme, en recherche comme en saisie manuelle,
 * puis le reste de la section (maquettes 01, 07 et 09 : 8 champs). « L'organisme de formation » :
 * l'organisme choisi (maquette 01 : 4 champs) ou sa dénomination, son adresse et son SIRET (6 champs).
 * « Votre choix » : deux zones de texte (maquette 01 : 2 champs). « Coût et financement » : les
 * frais pédagogiques (maquette 01 : 1 champ), le financement en cours de saisie tant que sa carte
 * est ouverte et, s'il en reste, le financement du reste à charge ; le devis est un document.
 */
export function findSectionFields(
  answers: SectionFieldsAnswers,
): Record<FormationSection, readonly FormationFieldName[]> {
  const { certificationViseeEntryMode, organismeFormationEntryMode } = answers;
  return {
    [FORMATION_SECTION.FORMATION]: [
      INTITULE_FORMATION_FIELD,
      ...REQUIRED_CERTIFICATION_VISEE_FIELDS[certificationViseeEntryMode],
      ...FORMATION_FIELDS,
    ],
    [FORMATION_SECTION.ORGANISME_FORMATION]: [
      ...REQUIRED_ORGANISME_FORMATION_FIELDS[organismeFormationEntryMode],
      ...CONTACT_ORGANISME_FORMATION_FIELDS,
    ],
    [FORMATION_SECTION.CHOIX]: CHOIX_FIELDS,
    [FORMATION_SECTION.COUT_FINANCEMENT]: [
      FRAIS_PEDAGOGIQUES_FIELD,
      ...findOpenFinancementFields(answers),
      ...findResteAChargeFields(answers),
    ],
  };
}

/**
 * Le code RNCP, le NDA, les frais d'inscription et les autres frais, facultatifs, sont contrôlés :
 * faux, ils comptent parmi les erreurs du volet.
 */
export function findSectionValidatedFields(
  answers: SectionFieldsAnswers,
): Record<FormationSection, readonly FormationFieldName[]> {
  const { certificationViseeEntryMode, organismeFormationEntryMode } = answers;
  return {
    [FORMATION_SECTION.FORMATION]: [
      INTITULE_FORMATION_FIELD,
      ...CERTIFICATION_VISEE_FIELDS[certificationViseeEntryMode],
      ...FORMATION_FIELDS,
    ],
    [FORMATION_SECTION.ORGANISME_FORMATION]: [
      ...ORGANISME_FORMATION_FIELDS[organismeFormationEntryMode],
      ...CONTACT_ORGANISME_FORMATION_FIELDS,
    ],
    [FORMATION_SECTION.CHOIX]: CHOIX_FIELDS,
    [FORMATION_SECTION.COUT_FINANCEMENT]: [
      FRAIS_PEDAGOGIQUES_FIELD,
      FRAIS_INSCRIPTION_FIELD,
      ...findOpenFinancementFields(answers),
      ...findResteAChargeFields(answers),
      AUTRES_FRAIS_FIELD,
    ],
  };
}
