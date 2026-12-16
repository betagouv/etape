import type { FlatAdresse } from "../etablissement/adresse-etablissement.js";
import type {
  ChangementOrganismeFormation,
  CheckedOrganismeFormation,
  FoundOrganismeFormation,
  OrganismeFormationSearchResult,
  SavedOrganismeFormation,
  StoredOrganismeFormation,
} from "./organisme-formation.types.js";

/**
 * Copie locale de la liste publique des organismes de formation : le ministère fait foi, la base
 * recopie. Une lecture rend l'adresse champ par champ, telle que la table la garde : c'est le
 * service qui en fait une adresse, ou l'écarte.
 */
export abstract class OrganismeFormationRepository {
  /**
   * Les organismes, retirés ou non selon `filter`, dont la dénomination, la commune, le code postal,
   * le SIRET ou le numéro de déclaration d'activité contient chaque mot, sans tenir compte des
   * accents ni de la casse : ceux dont la dénomination commence par le premier mot d'abord, puis par
   * ordre alphabétique. `limit` borne les organismes rendus, pas leur décompte.
   */
  abstract searchOrganismesFormation(
    words: string[],
    filter: { isRetire: boolean },
    limit: number,
  ): Promise<OrganismeFormationSearchResult<FlatAdresse<FoundOrganismeFormation>>>;
  /** Au moins un organisme en base. */
  abstract hasOrganismeFormation(): Promise<boolean>;
  /** Tous les organismes, retirés compris. */
  abstract findOrganismesFormation(): Promise<FlatAdresse<StoredOrganismeFormation>[]>;
  /** Donne son nouveau numéro de déclaration d'activité à un organisme connu. */
  abstract renumberOrganismeFormation(id: string, numeroDeclarationActivite: string): Promise<void>;
  /** Crée ou met à jour chaque organisme par son numéro, marque de retrait comprise. */
  abstract saveOrganismesFormation(organismesFormation: SavedOrganismeFormation[]): Promise<void>;
  /** Écrit pour chaque organisme l'adresse, son origine, le statut de diffusion et la date de vérification. */
  abstract saveCheckedOrganismesFormation(checked: CheckedOrganismeFormation[]): Promise<void>;
  /** Marque retirés les organismes `ids`. */
  abstract markOrganismesFormationRetire(ids: string[]): Promise<void>;
  /** Ajoute au journal les changements constatés. */
  abstract saveChangements(changements: ChangementOrganismeFormation[]): Promise<void>;
  /** Tout ou rien : les écritures de `run` passent par le repository qu'il reçoit. */
  abstract transaction<T>(
    run: (repository: OrganismeFormationRepository) => Promise<T>,
  ): Promise<T>;
}
