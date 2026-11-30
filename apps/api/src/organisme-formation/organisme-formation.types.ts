/** Organisme de formation tel que la liste publique du ministère du Travail le publie. */
export interface ImportedOrganismeFormation {
  numeroDeclarationActivite: string;
  /** Triés, sans le numéro courant. */
  previousNumerosDeclarationActivite: string[];
  denomination: string;
  siret: string;
  /** La voie. Dans la liste, voie, code postal et commune sont tous là ou tous absents. */
  adresse: string | null;
  codePostal: string | null;
  commune: string | null;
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
