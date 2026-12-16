import type { EntryMode } from "../../domain/entry-mode";
import {
  CERTIFICATION_VISEE_FIELDS,
  FORMATION_SECTION,
  ORGANISME_FORMATION_FIELDS,
  REQUIRED_CERTIFICATION_VISEE_FIELDS,
  REQUIRED_ORGANISME_FORMATION_FIELDS,
  type FormationFieldName,
  type FormationSection,
} from "../schema";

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

/** Ce qui décide des champs des sections : les modes de saisie du diplôme et de l'organisme. */
export interface SectionFieldsAnswers {
  certificationViseeEntryMode: EntryMode;
  organismeFormationEntryMode: EntryMode;
}

/**
 * « La formation » : l'intitulé, un champ pour le diplôme, en recherche comme en saisie manuelle,
 * puis le reste de la section (maquettes 01, 07 et 09 : 8 champs). « L'organisme de formation » :
 * l'organisme choisi (maquette 01 : 4 champs) ou sa dénomination, son adresse et son SIRET (6 champs).
 * « Votre choix » : deux zones de texte (maquette 01 : 2 champs).
 */
export function findSectionFields({
  certificationViseeEntryMode,
  organismeFormationEntryMode,
}: SectionFieldsAnswers): Record<FormationSection, readonly FormationFieldName[]> {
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
  };
}

/** Le code RNCP et le NDA, facultatifs, sont contrôlés : faux, ils comptent parmi les erreurs du volet. */
export function findSectionValidatedFields({
  certificationViseeEntryMode,
  organismeFormationEntryMode,
}: SectionFieldsAnswers): Record<FormationSection, readonly FormationFieldName[]> {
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
  };
}
