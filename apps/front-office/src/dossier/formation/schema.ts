import { CertificationSchema, OrganismeFormationSchema } from "@etape/api-contract";
import { z } from "zod";

import { parseInteger } from "@/lib/parse-integer";

import { ENTRY_MODE, type EntryMode } from "../domain/entry-mode";
import { formatCode } from "../domain/format-code";
import { LONGUEUR_MAX_TEXTE, LONGUEUR_MAX_TEXTE_MESSAGE } from "../domain/longueur-max-texte";
import { requireFilled } from "../domain/require-filled";
import { isSiretComplete, SIRET_MESSAGE } from "../domain/validate-siret";
import { TELEPHONE_MESSAGE, TELEPHONE_PATTERN } from "../domain/validate-telephone";
import { texteObligatoireSchema } from "../texte-obligatoire-schema";
import { dateFormationSchema } from "./date-formation-schema";
import {
  HORIZON_DATE_DEBUT_FORMATION_ANNEES,
  HORIZON_DATE_FIN_FORMATION_ANNEES,
  isDateDebutFormationAfterHorizon,
  isDateFinBeforeDebut,
  isDateFinFormationAfterHorizon,
} from "./domain/dates-formation";
import {
  CURRENT_FINANCEMENT_FIELD,
  CURRENT_FINANCEMENT_FIELD_LABEL,
  CURRENT_FINANCEMENT_PATH,
  findOpenFinancementFields,
  type CurrentFinancementPath,
} from "./domain/financement";
import { MODALITE_FORMATION } from "./domain/modalite-formation";
import { NIVEAU_CERTIFICATION } from "./domain/niveau-certification";
import { computeRecapitulatif, hasResteACharge } from "./domain/recapitulatif";
import {
  isNumeroDeclarationActiviteComplete,
  NUMERO_DECLARATION_ACTIVITE_MESSAGE,
} from "./domain/validate-numero-declaration-activite";
import {
  currentFinancementSchema,
  currentFinancementStateSchema,
  FINANCEMENT_REQUIRED_MESSAGES,
  financementSchema,
} from "./financement-schema";
import { heuresSchema } from "./heures-schema";
import { montantFacultatifSchema, montantSchema } from "./montant-schema";

const NUMERO_FICHE_RNCP_PATTERN = /^RNCP\d+$/;
// Les numéros en 08 passent : c'est souvent le standard d'un organisme.
const TELEPHONE_ORGANISME_FORMATION_PATTERN = /^0[1-9]/;

/**
 * Le plus d'heures de formation accepté par semaine : la durée maximale légale du travail sur
 * une semaine, pour arrêter une faute de frappe (« 350 » pour « 35 »).
 */
export const HEURES_PAR_SEMAINE_MAX = 48;

const REQUIRED_MESSAGES = {
  certificationVisee: "Veuillez choisir le diplôme, titre ou certificat délivré.",
  intituleCertificationVisee: "Veuillez saisir l’intitulé du diplôme, titre ou certificat.",
  organismeFormation: "Veuillez choisir l’organisme de formation.",
  denominationOrganismeFormation: "Veuillez saisir la dénomination de l’organisme de formation.",
  adresseOrganismeFormation: "Veuillez saisir l’adresse de l’organisme de formation.",
  siretOrganismeFormation: SIRET_MESSAGE,
  ...FINANCEMENT_REQUIRED_MESSAGES,
  financementResteACharge: "Veuillez indiquer comment vous financerez le reste à charge.",
} as const;

type RequiredFieldName = keyof typeof REQUIRED_MESSAGES;

/** Les champs exigés par chaque mode : le code RNCP et le niveau de la saisie manuelle sont facultatifs (maquette 07). */
export const REQUIRED_CERTIFICATION_VISEE_FIELDS: Record<EntryMode, readonly RequiredFieldName[]> =
  {
    [ENTRY_MODE.SEARCH]: ["certificationVisee"],
    [ENTRY_MODE.MANUAL]: ["intituleCertificationVisee"],
  };

/** Les champs exigés par chaque mode : le NDA et le domaine de la saisie manuelle sont facultatifs. */
export const REQUIRED_ORGANISME_FORMATION_FIELDS: Record<EntryMode, readonly RequiredFieldName[]> =
  {
    [ENTRY_MODE.SEARCH]: ["organismeFormation"],
    [ENTRY_MODE.MANUAL]: [
      "denominationOrganismeFormation",
      "adresseOrganismeFormation",
      "siretOrganismeFormation",
    ],
  };

/** Exigé seulement tant qu'il reste quelque chose à la charge du bénéficiaire. */
export const REQUIRED_RESTE_A_CHARGE_FIELDS: readonly RequiredFieldName[] = [
  "financementResteACharge",
];

/** Une zone de texte facultative, limitée à `LONGUEUR_MAX_TEXTE` caractères. */
const texteFacultatifSchema = z.string().trim().max(LONGUEUR_MAX_TEXTE, LONGUEUR_MAX_TEXTE_MESSAGE);

const baseFormationSchema = z.object({
  intituleFormation: z.string().trim().min(1, "Veuillez saisir l’intitulé de la formation."),
  certificationViseeEntryMode: z.enum(ENTRY_MODE),
  certificationVisee: CertificationSchema.nullable(),
  intituleCertificationVisee: z.string().trim(),
  // Le champ n'est mis en forme qu'à sa sortie : un envoi par Entrée arrive avec la saisie brute.
  numeroFiche: z.string().transform(formatCode),
  niveauCertification: z.enum(NIVEAU_CERTIFICATION).optional(),
  dureeFormation: heuresSchema("Veuillez indiquer la durée totale de la formation.", "400"),
  heuresParSemaine: heuresSchema("Veuillez indiquer le nombre d’heures par semaine.", "35").refine(
    (value) => (parseInteger(value) ?? 0) <= HEURES_PAR_SEMAINE_MAX,
    `Indiquez au plus ${HEURES_PAR_SEMAINE_MAX} heures par semaine.`,
  ),
  dateDebutFormation: dateFormationSchema(
    "Veuillez choisir la date de début de la formation.",
    isDateDebutFormationAfterHorizon,
    HORIZON_DATE_DEBUT_FORMATION_ANNEES,
  ),
  dateFinFormation: dateFormationSchema(
    "Veuillez choisir la date de fin de la formation.",
    isDateFinFormationAfterHorizon,
    HORIZON_DATE_FIN_FORMATION_ANNEES,
  ),
  modalitesFormation: z
    .array(z.enum(MODALITE_FORMATION))
    .min(1, "Veuillez indiquer comment se déroule la formation."),
  contenuFormation: texteObligatoireSchema("Veuillez décrire le contenu de la formation."),
  organismeFormationEntryMode: z.enum(ENTRY_MODE),
  organismeFormation: OrganismeFormationSchema.nullable(),
  denominationOrganismeFormation: z.string().trim(),
  adresseOrganismeFormation: z.string().trim(),
  siretOrganismeFormation: z.string(),
  // Recopié du devis, le numéro arrive souvent avec des espaces.
  numeroDeclarationActivite: z.string().transform(formatCode),
  domaineFormation: z.string().trim(),
  telephoneOrganismeFormation: z
    .string()
    .min(1, "Veuillez saisir le téléphone de l’organisme.")
    .regex(TELEPHONE_PATTERN, TELEPHONE_MESSAGE)
    .regex(TELEPHONE_ORGANISME_FORMATION_PATTERN, "Le numéro doit commencer par 01 à 09."),
  emailOrganismeFormation: z
    .string()
    .trim()
    .min(1, "Veuillez saisir l’adresse e-mail de l’organisme.")
    .pipe(z.email("Saisissez une adresse e-mail valide, par exemple contact@organisme.fr.")),
  lieuFormation: z.string().trim().min(1, "Veuillez indiquer le lieu de la formation."),
  motivationChoixFormation: texteObligatoireSchema(
    "Veuillez indiquer pourquoi vous avez choisi cette formation plutôt qu’une autre.",
  ),
  apportFormation: texteObligatoireSchema(
    "Veuillez indiquer en quoi cette formation vous prépare à votre futur métier.",
  ),
  fraisPedagogiques: montantSchema("Veuillez indiquer les frais pédagogiques."),
  fraisInscription: montantFacultatifSchema,
  // Le financement en cours de saisie : ses champs ne sont exigés que tant que sa carte est ouverte.
  currentFinancement: currentFinancementSchema,
  ...currentFinancementStateSchema.shape,
  // Les financements validés, contrôlés à leur validation (`createFinancement`).
  financements: z.array(financementSchema),
  financementResteACharge: texteFacultatifSchema,
  autresFrais: texteFacultatifSchema,
});

/** Les champs que lit le contrôle d'ensemble : il ne s'exécute que s'ils ont le bon type. */
const refinedFieldsSchema = baseFormationSchema
  .pick({
    certificationViseeEntryMode: true,
    certificationVisee: true,
    intituleCertificationVisee: true,
    numeroFiche: true,
    organismeFormationEntryMode: true,
    organismeFormation: true,
    denominationOrganismeFormation: true,
    adresseOrganismeFormation: true,
    siretOrganismeFormation: true,
    numeroDeclarationActivite: true,
    hasCurrentFinancement: true,
    financements: true,
  })
  .extend({
    // Le montant n'y garde que son type : faux, il couperait sinon le contrôle des autres champs.
    currentFinancement: currentFinancementSchema.extend({ montantDemande: z.string() }),
    dateDebutFormation: z.string(),
    dateFinFormation: z.string(),
    fraisPedagogiques: z.string(),
    fraisInscription: z.string(),
    financementResteACharge: z.string(),
  });

/**
 * Le schéma du formulaire « Ma formation » ; pour le diplôme comme pour l'organisme, seuls les
 * champs du mode de saisie en cours sont exigés, et la date de fin tombe après la date de début.
 * Les champs du financement en cours de saisie sont exigés tant que sa carte est ouverte, et le
 * financement du reste à charge seulement s'il reste quelque chose à charge.
 */
export const formationSchema = baseFormationSchema.superRefine(
  (data, ctx) => {
    if (isDateFinBeforeDebut(data.dateFinFormation, data.dateDebutFormation)) {
      ctx.addIssue({
        code: "custom",
        path: ["dateFinFormation"],
        message: "La date de fin doit être après la date de début.",
      });
    }

    requireFilled(
      ctx,
      data,
      REQUIRED_CERTIFICATION_VISEE_FIELDS[data.certificationViseeEntryMode],
      REQUIRED_MESSAGES,
    );
    // Facultatif : contrôlé seulement s'il est rempli.
    if (
      data.certificationViseeEntryMode === ENTRY_MODE.MANUAL &&
      data.numeroFiche !== "" &&
      !NUMERO_FICHE_RNCP_PATTERN.test(data.numeroFiche)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["numeroFiche"],
        message: "Le code RNCP comporte RNCP suivi de chiffres, par exemple RNCP12345.",
      });
    }

    requireFilled(
      ctx,
      data,
      REQUIRED_ORGANISME_FORMATION_FIELDS[data.organismeFormationEntryMode],
      REQUIRED_MESSAGES,
    );
    if (data.organismeFormationEntryMode === ENTRY_MODE.MANUAL) {
      // Vide, il est déjà signalé parmi les champs exigés.
      if (
        data.siretOrganismeFormation.trim() !== "" &&
        !isSiretComplete(data.siretOrganismeFormation)
      ) {
        ctx.addIssue({ code: "custom", path: ["siretOrganismeFormation"], message: SIRET_MESSAGE });
      }

      // Facultatif : contrôlé seulement s'il est rempli.
      if (
        data.numeroDeclarationActivite !== "" &&
        !isNumeroDeclarationActiviteComplete(data.numeroDeclarationActivite)
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["numeroDeclarationActivite"],
          message: NUMERO_DECLARATION_ACTIVITE_MESSAGE,
        });
      }
    }

    requireFilled(ctx, data, findOpenFinancementFields(data), REQUIRED_MESSAGES);

    if (hasResteACharge(computeRecapitulatif(data)))
      requireFilled(ctx, data, REQUIRED_RESTE_A_CHARGE_FIELDS, REQUIRED_MESSAGES);
  },
  {
    // Sans `when`, zod saute ce contrôle dès qu'un champ est rejeté d'emblée : le diplôme et
    // l'organisme n'apparaîtraient qu'au second envoi.
    when: ({ value }) => refinedFieldsSchema.safeParse(value).success,
  },
);

/** Les valeurs du formulaire « Ma formation », telles que le schéma les valide. */
export type FormationFormData = z.infer<typeof formationSchema>;

/** Nom d'un champ du formulaire, tel que react-hook-form le connaît : un champ du financement en cours se nomme par son chemin. */
export type FormationFieldName = keyof FormationFormData | CurrentFinancementPath;

/** Les noms des champs du volet, pour `setValue`, `useWatch` et les `name` des champs. */
export const FORMATION_FIELD = {
  INTITULE_FORMATION: "intituleFormation",
  CERTIFICATION_VISEE_ENTRY_MODE: "certificationViseeEntryMode",
  CERTIFICATION_VISEE: "certificationVisee",
  INTITULE_CERTIFICATION_VISEE: "intituleCertificationVisee",
  NUMERO_FICHE: "numeroFiche",
  NIVEAU_CERTIFICATION: "niveauCertification",
  DUREE_FORMATION: "dureeFormation",
  HEURES_PAR_SEMAINE: "heuresParSemaine",
  DATE_DEBUT_FORMATION: "dateDebutFormation",
  DATE_FIN_FORMATION: "dateFinFormation",
  MODALITES_FORMATION: "modalitesFormation",
  CONTENU_FORMATION: "contenuFormation",
  ORGANISME_FORMATION_ENTRY_MODE: "organismeFormationEntryMode",
  ORGANISME_FORMATION: "organismeFormation",
  DENOMINATION_ORGANISME_FORMATION: "denominationOrganismeFormation",
  ADRESSE_ORGANISME_FORMATION: "adresseOrganismeFormation",
  SIRET_ORGANISME_FORMATION: "siretOrganismeFormation",
  NUMERO_DECLARATION_ACTIVITE: "numeroDeclarationActivite",
  DOMAINE_FORMATION: "domaineFormation",
  TELEPHONE_ORGANISME_FORMATION: "telephoneOrganismeFormation",
  EMAIL_ORGANISME_FORMATION: "emailOrganismeFormation",
  LIEU_FORMATION: "lieuFormation",
  MOTIVATION_CHOIX_FORMATION: "motivationChoixFormation",
  APPORT_FORMATION: "apportFormation",
  FRAIS_PEDAGOGIQUES: "fraisPedagogiques",
  FRAIS_INSCRIPTION: "fraisInscription",
  CURRENT_FINANCEMENT: CURRENT_FINANCEMENT_FIELD,
  FINANCEUR: CURRENT_FINANCEMENT_PATH.financeur,
  PRECISION_FINANCEUR: CURRENT_FINANCEMENT_PATH.precisionFinanceur,
  MONTANT_DEMANDE: CURRENT_FINANCEMENT_PATH.montantDemande,
  STATUT_DEMANDE: CURRENT_FINANCEMENT_PATH.statutDemande,
  HAS_CURRENT_FINANCEMENT: "hasCurrentFinancement",
  CURRENT_FINANCEMENT_ID: "currentFinancementId",
  FINANCEMENTS: "financements",
  FINANCEMENT_RESTE_A_CHARGE: "financementResteACharge",
  AUTRES_FRAIS: "autresFrais",
} as const satisfies Record<string, FormationFieldName>;

/** Libellés des champs saisis, partagés par le formulaire et l'annonce de leurs erreurs. */
export const FORMATION_FIELD_LABEL: Record<
  Exclude<
    FormationFieldName,
    | "certificationViseeEntryMode"
    | "organismeFormationEntryMode"
    | "currentFinancement"
    | "hasCurrentFinancement"
    | "currentFinancementId"
    | "financements"
  >,
  string
> = {
  intituleFormation: "Intitulé de la formation",
  certificationVisee: "Diplôme, titre ou certificat délivré",
  intituleCertificationVisee: "Intitulé du diplôme, titre ou certificat",
  numeroFiche: "Code RNCP",
  niveauCertification: "Niveau de la certification que vous visez",
  dureeFormation: "Durée totale",
  heuresParSemaine: "Heures par semaine",
  dateDebutFormation: "Date de début",
  dateFinFormation: "Date de fin",
  modalitesFormation: "Comment se déroule la formation ?",
  contenuFormation: "Contenu de la formation",
  organismeFormation: "Organisme de formation",
  denominationOrganismeFormation: "Dénomination de l’organisme de formation",
  adresseOrganismeFormation: "Adresse",
  siretOrganismeFormation: "SIRET",
  numeroDeclarationActivite: "N° de déclaration d’activité (NDA)",
  domaineFormation: "Domaine de la formation",
  telephoneOrganismeFormation: "Téléphone de l’organisme",
  emailOrganismeFormation: "Adresse e-mail de l’organisme",
  lieuFormation: "Lieu de la formation",
  motivationChoixFormation: "Pourquoi avez-vous choisi cette formation plutôt qu’une autre ?",
  apportFormation: "En quoi cette formation vous prépare-t-elle à votre futur métier ?",
  fraisPedagogiques: "Frais pédagogiques",
  fraisInscription: "Frais d’inscription",
  ...CURRENT_FINANCEMENT_FIELD_LABEL,
  financementResteACharge: "Comment financerez-vous le reste à charge ?",
  autresFrais: "Autres frais liés à la formation",
};

/** L'aide de « En quoi cette formation vous prépare-t-elle à votre futur métier ? », en deux lignes (maquette 01). */
export const APPORT_FORMATION_DESCRIPTION =
  "Ce qu’elle vous apporte par rapport aux compétences à acquérir, et les prérequis que vous remplissez.\nVous pourrez déposer dans «\u00a0Mes documents\u00a0» le bilan de positionnement et les justificatifs de prérequis demandés par l’organisme.";

/** Les sections du volet, chacune avec son compteur. */
export const FORMATION_SECTION = {
  FORMATION: "formation",
  ORGANISME_FORMATION: "organismeFormation",
  CHOIX: "choix",
  COUT_FINANCEMENT: "coutFinancement",
} as const;

/** Une section du volet, parmi celles de `FORMATION_SECTION`. */
export type FormationSection = (typeof FORMATION_SECTION)[keyof typeof FORMATION_SECTION];

/** Les champs de chaque mode de saisie du diplôme ; le niveau, choisi dans une liste, n'a rien à contrôler. */
export const CERTIFICATION_VISEE_FIELDS: Record<EntryMode, readonly FormationFieldName[]> = {
  [ENTRY_MODE.SEARCH]: ["certificationVisee"],
  [ENTRY_MODE.MANUAL]: ["intituleCertificationVisee", "numeroFiche"],
};

/** Les champs de chaque mode de saisie de l'organisme ; le domaine, en texte libre, n'a rien à contrôler. */
export const ORGANISME_FORMATION_FIELDS: Record<EntryMode, readonly FormationFieldName[]> = {
  [ENTRY_MODE.SEARCH]: ["organismeFormation"],
  [ENTRY_MODE.MANUAL]: [
    "denominationOrganismeFormation",
    "adresseOrganismeFormation",
    "siretOrganismeFormation",
    "numeroDeclarationActivite",
  ],
};
