import type { StatutDiffusion } from "../etablissement/etablissement.types.js";

/** D'où vient l'adresse gardée : de la liste publique, ou de l'établissement du SIRET dans Sirene. */
export const ORIGINE_ADRESSE = {
  LISTE_PUBLIQUE: "LISTE_PUBLIQUE",
  SIRENE: "SIRENE",
} as const;

export type OrigineAdresse = (typeof ORIGINE_ADRESSE)[keyof typeof ORIGINE_ADRESSE];

export const TYPE_CHANGEMENT = {
  NUMERO_DECLARATION_ACTIVITE: "NUMERO_DECLARATION_ACTIVITE",
  SIRET: "SIRET",
  ADRESSE: "ADRESSE",
  STATUT_DIFFUSION: "STATUT_DIFFUSION",
} as const;

export type TypeChangement = (typeof TYPE_CHANGEMENT)[keyof typeof TYPE_CHANGEMENT];

/** La voie, le code postal et la commune : dans la liste, tous là ou tous absents. */
export interface AdresseOrganismeFormation {
  adresse: string | null;
  codePostal: string | null;
  commune: string | null;
}

/** Organisme de formation tel que la liste publique du ministère du Travail le publie. */
export interface ImportedOrganismeFormation extends AdresseOrganismeFormation {
  numeroDeclarationActivite: string;
  /** Triés, sans le numéro courant. */
  previousNumerosDeclarationActivite: string[];
  denomination: string;
  siret: string;
  codeRegion: string;
  isQualiopiActionFormation: boolean;
  isQualiopiBilanCompetences: boolean;
  isQualiopiVae: boolean;
  isQualiopiApprentissage: boolean;
}

/** Liste du jour : ses organismes, et le nombre de lignes écartées faute d'être lisibles. */
export interface ListePublique {
  organismesFormation: ImportedOrganismeFormation[];
  invalidRowCount: number;
}

/** Ce que l'import ne lit pas dans la liste : il le reprend de la base, ou le remet à vide. */
export interface AdresseTracking {
  origineAdresse: OrigineAdresse | null;
  statutDiffusion: StatutDiffusion | null;
  /** Vide : Sirene reste à interroger pour ce SIRET. */
  sireneCheckedAt: Date | null;
}

/** Ce que l'import relit de la base pour comparer la liste du jour à l'état connu. */
export interface StoredOrganismeFormation extends AdresseOrganismeFormation, AdresseTracking {
  id: string;
  numeroDeclarationActivite: string;
  siret: string;
  isRetire: boolean;
}

/** Ligne que l'import écrit : celle de la liste, complétée de ce que la base savait déjà. */
export type SavedOrganismeFormation = ImportedOrganismeFormation &
  AdresseTracking & { isRetire: boolean };

/** Changement constaté par un import ; un premier renseignement n'en est pas un. */
export interface ChangementOrganismeFormation {
  organismeFormationId: string;
  typeChangement: TypeChangement;
  previousValue: string;
  /** Vide quand la valeur a disparu. */
  newValue: string | null;
}

/** Ce que Sirene a répondu pour un organisme : l'adresse de son SIRET, ou rien s'il ne le connaît pas. */
export type CheckedOrganismeFormation = AdresseOrganismeFormation &
  AdresseTracking & { id: string };

/** Ce qu'une vérification dans Sirene doit écrire, et ce qu'elle n'a pas pu lire. */
export interface SireneCheck {
  checked: CheckedOrganismeFormation[];
  changements: ChangementOrganismeFormation[];
  /** Organismes dont Sirene ne connaît pas le SIRET. */
  unknownSiretCount: number;
  /** Organismes dont Sirene rend l'établissement sous une forme illisible. */
  invalidSiretCount: number;
}

/** Organisme connu sous un autre numéro, que la liste du jour publie sous `numeroDeclarationActivite`. */
export interface RenumberedOrganismeFormation {
  id: string;
  numeroDeclarationActivite: string;
}

/** Ce qu'un import doit écrire pour que la base reflète la liste du jour. */
export interface ImportPlan {
  renumbered: RenumberedOrganismeFormation[];
  organismesFormation: SavedOrganismeFormation[];
  retireIds: string[];
  changements: ChangementOrganismeFormation[];
}

/** Organisme de la liste trouvé par une recherche. */
export interface FoundOrganismeFormation extends AdresseOrganismeFormation {
  numeroDeclarationActivite: string;
  siret: string;
  denomination: string;
  statutDiffusion: StatutDiffusion | null;
  isQualiopiActionFormation: boolean;
}

/** `organismeFormationCount` compte tous les organismes trouvés, au-delà de ceux rendus. */
export interface OrganismeFormationSearchResult {
  organismeFormationCount: number;
  organismesFormation: FoundOrganismeFormation[];
}
