import { quote } from "@/lib/quote";

import { listFilledFields } from "../../domain/volet-progress";
import { formatMontant, parseMontant } from "./montant";

/** Les financeurs proposés (liste transmise le 2026-12-17) ; « Autre », le dernier, se précise en texte libre. */
export const FINANCEUR = {
  CPF: "cpf",
  FRANCE_TRAVAIL: "france-travail",
  AUTRE: "autre",
} as const;

/** Un financeur, parmi ceux de `FINANCEUR`. */
export type Financeur = (typeof FINANCEUR)[keyof typeof FINANCEUR];

/** Le libellé de chaque financeur, dans l'ordre de la liste. */
export const FINANCEUR_LABEL: Record<Financeur, string> = {
  [FINANCEUR.CPF]: "Compte personnel de formation (CPF)",
  [FINANCEUR.FRANCE_TRAVAIL]: "France Travail",
  [FINANCEUR.AUTRE]: "Autre",
};

/** Où en est la demande faite à un financeur. */
export const STATUT_DEMANDE = {
  NON_ENVOYEE: "non-envoyee",
  EN_COURS: "en-cours",
  ACCORDEE: "accordee",
} as const;

/** Un statut de demande, parmi ceux de `STATUT_DEMANDE`. */
export type StatutDemande = (typeof STATUT_DEMANDE)[keyof typeof STATUT_DEMANDE];

/** Les réponses à « Où en est votre demande ? », dans l'ordre d'affichage (maquette 11). */
export const STATUT_DEMANDE_LABEL: Record<StatutDemande, string> = {
  [STATUT_DEMANDE.NON_ENVOYEE]: "Je n’ai pas encore fait la demande",
  [STATUT_DEMANDE.EN_COURS]: "La demande est en cours",
  [STATUT_DEMANDE.ACCORDEE]: "La demande est accordée",
};

/** L'étiquette d'un financement validé (maquette 13). */
export const STATUT_DEMANDE_TAG_LABEL: Record<StatutDemande, string> = {
  [STATUT_DEMANDE.NON_ENVOYEE]: "Demande non envoyée",
  [STATUT_DEMANDE.EN_COURS]: "Demande en cours",
  [STATUT_DEMANDE.ACCORDEE]: "Accordé",
};

/** Le financement en cours de saisie, tel que le formulaire le porte. */
export interface CurrentFinancement {
  financeur?: Financeur;
  precisionFinanceur: string;
  montantDemande: string;
  statutDemande?: StatutDemande;
}

/** Un financement validé. */
export interface Financement extends CurrentFinancement {
  id: string;
  financeur: Financeur;
  statutDemande: StatutDemande;
}

/** La saisie telle qu'elle s'ouvre pour un nouveau financement, et telle qu'elle se referme. */
export const EMPTY_CURRENT_FINANCEMENT: CurrentFinancement = {
  precisionFinanceur: "",
  montantDemande: "",
};

/** Ce que le formulaire du volet porte pour ses financements. */
export interface FinancementsValues {
  currentFinancement: CurrentFinancement;
  /** Vrai tant que la carte de saisie est ouverte. */
  hasCurrentFinancement: boolean;
  /** Le financement validé que la saisie modifie ; `null` pour un nouveau financement. */
  currentFinancementId: string | null;
  financements: Financement[];
}

/** Les financements à l'ouverture du formulaire : aucun, et la carte de saisie fermée (maquette 01). */
export function createFinancementsValues(): FinancementsValues {
  return {
    currentFinancement: { ...EMPTY_CURRENT_FINANCEMENT },
    hasCurrentFinancement: false,
    currentFinancementId: null,
    financements: [],
  };
}

/** Le champ objet du formulaire qui porte le financement en cours de saisie. */
export const CURRENT_FINANCEMENT_FIELD = "currentFinancement";

/** Le chemin d'un champ de la saisie en cours dans le formulaire du volet. */
export type CurrentFinancementPath<
  TName extends keyof CurrentFinancement = keyof CurrentFinancement,
> = `${typeof CURRENT_FINANCEMENT_FIELD}.${TName}`;

/** Le chemin de chaque champ de la saisie en cours : le nom du champ, son `id` et la clé de son libellé. */
export const CURRENT_FINANCEMENT_PATH: {
  [TName in keyof CurrentFinancement]-?: CurrentFinancementPath<TName>;
} = {
  financeur: "currentFinancement.financeur",
  precisionFinanceur: "currentFinancement.precisionFinanceur",
  montantDemande: "currentFinancement.montantDemande",
  statutDemande: "currentFinancement.statutDemande",
};

/** Nom d'un champ du financement en cours de saisie, dans son objet. */
export type FinancementFieldName = keyof CurrentFinancement;

/** Tous les champs du financement en cours de saisie, dans l'ordre de la page (maquette 11). */
export const FINANCEMENT_FIELDS: readonly FinancementFieldName[] = [
  "financeur",
  "montantDemande",
  "precisionFinanceur",
  "statutDemande",
];

/** Libellés des champs du financement en cours de saisie, par le chemin du champ. */
export const CURRENT_FINANCEMENT_FIELD_LABEL: Record<CurrentFinancementPath, string> = {
  [CURRENT_FINANCEMENT_PATH.financeur]: "Financeur",
  [CURRENT_FINANCEMENT_PATH.precisionFinanceur]: "Précisez le financeur",
  [CURRENT_FINANCEMENT_PATH.montantDemande]: "Montant demandé",
  [CURRENT_FINANCEMENT_PATH.statutDemande]: "Où en est votre demande ?",
};

const PRECISION_FIELD: FinancementFieldName = "precisionFinanceur";

/** Vrai pour le financeur qui se précise en texte libre : « Autre » (maquette 11). */
export function isPrecisionFinanceurRequired(financeur: Financeur | undefined): boolean {
  return financeur === FINANCEUR.AUTRE;
}

/** Les champs qu'exige le financement en cours : la précision n'est demandée que pour « Autre ». */
export function findFinancementFields(
  financeur: Financeur | undefined,
): readonly FinancementFieldName[] {
  if (isPrecisionFinanceurRequired(financeur)) return FINANCEMENT_FIELDS;
  return FINANCEMENT_FIELDS.filter((name) => name !== PRECISION_FIELD);
}

/** Ce qui décide des champs du financement en cours de saisie. */
export interface OpenFinancement {
  currentFinancement: Pick<CurrentFinancement, "financeur">;
  /** Vrai tant que la carte de saisie d'un financement est ouverte. */
  hasCurrentFinancement: boolean;
}

/**
 * Les champs du financement en cours de saisie ne sont demandés que tant que sa carte est
 * ouverte : un financement validé ne compte plus (décision du 2026-12-16). Chaque champ est rendu
 * par son chemin dans le formulaire du volet.
 */
export function findOpenFinancementFields({
  currentFinancement,
  hasCurrentFinancement,
}: OpenFinancement): readonly CurrentFinancementPath[] {
  if (!hasCurrentFinancement) return [];
  return findFinancementFields(currentFinancement.financeur).map(
    (name) => CURRENT_FINANCEMENT_PATH[name],
  );
}

/** Vrai quand tous les champs exigés du financement en cours sont remplis : le bouton de validation n'est plus grisé. */
export function isFinancementFilled(current: CurrentFinancement): boolean {
  const fields = findFinancementFields(current.financeur);
  return listFilledFields(current, fields).length === fields.length;
}

/** La saisie qui rouvre un financement validé : ce qu'il porte, sans son `id`. */
export function createCurrentFinancement({
  financeur,
  precisionFinanceur,
  montantDemande,
  statutDemande,
}: Financement): CurrentFinancement {
  return { financeur, precisionFinanceur, montantDemande, statutDemande };
}

/**
 * Le financement validé à partir de la saisie en cours ; rien tant que le financeur ou le statut
 * manque. La précision ne se garde que pour « Autre » : celle d'un financeur quitté ne suit pas.
 */
export function createFinancement(
  id: string,
  { financeur, precisionFinanceur, montantDemande, statutDemande }: CurrentFinancement,
): Financement | undefined {
  if (financeur === undefined || statutDemande === undefined) return undefined;
  return {
    id,
    financeur,
    precisionFinanceur: isPrecisionFinanceurRequired(financeur) ? precisionFinanceur.trim() : "",
    montantDemande: montantDemande.trim(),
    statutDemande,
  };
}

/** « Financement 1 » : le titre de la carte, d'après le rang du financement dans la liste. */
export function formatFinancementLabel(index: number): string {
  return `Financement ${index + 1}`;
}

/** Ce qui nomme un financement validé : le libellé de son financeur, ou sa précision pour « Autre » (maquette 13). */
export function findFinancementIntitule({
  financeur,
  precisionFinanceur,
}: Pick<Financement, "financeur" | "precisionFinanceur">): string {
  return isPrecisionFinanceurRequired(financeur) ? precisionFinanceur : FINANCEUR_LABEL[financeur];
}

/** « 400 € » : le montant d'un financement validé, tel que sa carte l'affiche. */
export function formatMontantDemande({
  montantDemande,
}: Pick<Financement, "montantDemande">): string {
  return formatMontant(parseMontant(montantDemande) ?? 0);
}

/** Le nombre de financements que le volet peut porter (décision du 2026-12-16, comme les démarches). */
export const NOMBRE_MAX_FINANCEMENTS = 20;

/** Sous le bouton d'ajout, quand le maximum est atteint. */
export const MAX_FINANCEMENTS_MESSAGE = `Vous pouvez déclarer ${NOMBRE_MAX_FINANCEMENTS} financements au maximum.`;

/** Vrai tant que le volet peut recevoir un financement de plus. */
export function canAddFinancement(financementCount: number): boolean {
  return financementCount < NOMBRE_MAX_FINANCEMENTS;
}

/** Pour la région `role="status"` : « Financement 1 enregistré. » */
export function formatFinancementAnnouncement(index: number): string {
  return `${formatFinancementLabel(index)} enregistré.`;
}

/** Pour la région `role="status"` : « Saisie du financement 2 annulée. » */
export function formatCancelAnnouncement(index: number): string {
  return `Saisie du financement ${index + 1} annulée.`;
}

/** Sous le titre d'un financement validé, quand on veut le modifier alors qu'une autre saisie est ouverte. */
export const EDIT_BLOCKED_MESSAGE =
  "Validez ou annulez le financement en cours avant de modifier celui-ci.";

/** Le libellé visible du bouton qui rouvre un financement validé (maquette 13). */
export const EDIT_LABEL = "Modifier le financement";

/** Le nom accessible de ce bouton : « Modifier le financement 1 ». */
export function formatEditLabel(index: number): string {
  return `${EDIT_LABEL} ${index + 1}`;
}

/** Pour la région `role="status"` : « Financement 1 modifié. » */
export function formatEditAnnouncement(index: number): string {
  return `${formatFinancementLabel(index)} modifié.`;
}

/** Pour la région `role="status"` : « Modification du financement 1 annulée. » */
export function formatEditCancelAnnouncement(index: number): string {
  return `Modification du financement ${index + 1} annulée.`;
}

/** Le titre de la fenêtre qui confirme la suppression d'un financement (maquette 13 bis). */
export const REMOVAL_TITLE = "Supprimer le financement ?";

/** Sous ce titre : ce que la suppression emporte. */
export const REMOVAL_MESSAGE = `En cliquant sur ${quote("Supprimer")}, le financement suivant sera supprimé de votre dossier.`;

/** Le nom accessible de la corbeille d'un financement validé : « Supprimer le financement 1 ». */
export function formatRemoveLabel(index: number): string {
  return `Supprimer le financement ${index + 1}`;
}

/** Pour la région `role="status"` : « Financement 1 supprimé. » */
export function formatRemovalAnnouncement(index: number): string {
  return `${formatFinancementLabel(index)} supprimé.`;
}
