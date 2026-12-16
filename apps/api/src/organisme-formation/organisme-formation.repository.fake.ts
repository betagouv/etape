import { normalizeForSearch } from "@etape/utils/text";

import { flattenAdresse, type FlatAdresse } from "../etablissement/adresse-etablissement.js";
import type { OrganismeFormationRepository } from "./organisme-formation.repository.js";
import type {
  ChangementOrganismeFormation,
  CheckedOrganismeFormation,
  FoundOrganismeFormation,
  OrganismeFormationSearchResult,
  SavedOrganismeFormation,
  StoredOrganismeFormation,
} from "./organisme-formation.types.js";

type FakeOrganismeFormation = SavedOrganismeFormation & { id: string };

/**
 * Double de test : les organismes en mémoire, écrits comme la base les écrit.
 * Exclu du build (`tsconfig.build.json`).
 */
export class FakeOrganismeFormationRepository implements OrganismeFormationRepository {
  /** Par identifiant. */
  readonly organismesFormation = new Map<string, FakeOrganismeFormation>();
  readonly changements: ChangementOrganismeFormation[] = [];

  async searchOrganismesFormation(
    words: string[],
    { isRetire }: { isRetire: boolean },
    limit: number,
  ): Promise<OrganismeFormationSearchResult<FlatAdresse<FoundOrganismeFormation>>> {
    const searchedWords = words.map(normalizeForSearch);
    const [firstWord = ""] = searchedWords;

    const found = [...this.organismesFormation.values()]
      .filter((organismeFormation) => organismeFormation.isRetire === isRetire)
      .map((organismeFormation) => {
        const { numeroDeclarationActivite, siret, denomination, adresse } = organismeFormation;

        return {
          sortKey: normalizeForSearch(denomination),
          searchKey: normalizeForSearch(
            [
              denomination,
              adresse?.commune,
              adresse?.codePostal,
              siret,
              numeroDeclarationActivite,
            ].join(" "),
          ),
          organismeFormation: {
            numeroDeclarationActivite,
            siret,
            denomination,
            adresse,
            statutDiffusion: organismeFormation.statutDiffusion,
            isQualiopiActionFormation: organismeFormation.isQualiopiActionFormation,
          },
        };
      })
      .filter(({ searchKey }) => searchedWords.every((word) => searchKey.includes(word)))
      .sort(
        (a, b) =>
          Number(b.sortKey.startsWith(firstWord)) - Number(a.sortKey.startsWith(firstWord)) ||
          a.sortKey.localeCompare(b.sortKey) ||
          (a.organismeFormation.adresse?.commune ?? "").localeCompare(
            b.organismeFormation.adresse?.commune ?? "",
          ) ||
          a.organismeFormation.numeroDeclarationActivite.localeCompare(
            b.organismeFormation.numeroDeclarationActivite,
          ),
      );

    return {
      organismeFormationCount: found.length,
      organismesFormation: found
        .slice(0, limit)
        .map(({ organismeFormation }) => flattenAdresse(organismeFormation)),
    };
  }

  async hasOrganismeFormation(): Promise<boolean> {
    return this.organismesFormation.size > 0;
  }

  async findOrganismesFormation(): Promise<FlatAdresse<StoredOrganismeFormation>[]> {
    return [...this.organismesFormation.values()].map((organismeFormation) =>
      flattenAdresse(organismeFormation),
    );
  }

  async renumberOrganismeFormation(id: string, numeroDeclarationActivite: string): Promise<void> {
    const organismeFormation = this.organismesFormation.get(id);
    if (!organismeFormation) throw new Error(`Organisme de formation ${id} inconnu`);

    this.organismesFormation.set(id, { ...organismeFormation, numeroDeclarationActivite });
  }

  async saveOrganismesFormation(organismesFormation: SavedOrganismeFormation[]): Promise<void> {
    for (const organismeFormation of organismesFormation) {
      const id =
        this.findByNumero(organismeFormation.numeroDeclarationActivite)?.id ??
        `organisme-formation-${this.organismesFormation.size + 1}`;
      this.organismesFormation.set(id, { ...organismeFormation, id });
    }
  }

  async saveCheckedOrganismesFormation(checked: CheckedOrganismeFormation[]): Promise<void> {
    for (const { id, ...tracking } of checked) {
      const organismeFormation = this.organismesFormation.get(id);
      if (organismeFormation)
        this.organismesFormation.set(id, { ...organismeFormation, ...tracking });
    }
  }

  async markOrganismesFormationRetire(ids: string[]): Promise<void> {
    for (const id of ids) {
      const organismeFormation = this.organismesFormation.get(id);
      if (organismeFormation) {
        this.organismesFormation.set(id, { ...organismeFormation, isRetire: true });
      }
    }
  }

  async saveChangements(changements: ChangementOrganismeFormation[]): Promise<void> {
    this.changements.push(...changements);
  }

  transaction<T>(run: (repository: OrganismeFormationRepository) => Promise<T>): Promise<T> {
    return run(this);
  }

  findByNumero(numeroDeclarationActivite: string): FakeOrganismeFormation | undefined {
    return [...this.organismesFormation.values()].find(
      (organismeFormation) =>
        organismeFormation.numeroDeclarationActivite === numeroDeclarationActivite,
    );
  }
}
