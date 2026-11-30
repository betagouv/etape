import type { OrganismeFormationRepository } from "./organisme-formation.repository.js";
import type {
  ChangementOrganismeFormation,
  CheckedOrganismeFormation,
  SavedOrganismeFormation,
  StoredOrganismeFormation,
} from "./organisme-formation.types.js";

type FakeOrganismeFormation = SavedOrganismeFormation & { id: string; isRetire: boolean };

/**
 * Double de test : les organismes en mémoire, écrits comme la base les écrit.
 * Exclu du build (`tsconfig.build.json`).
 */
export class FakeOrganismeFormationRepository implements OrganismeFormationRepository {
  /** Par identifiant. */
  readonly organismesFormation = new Map<string, FakeOrganismeFormation>();
  readonly changements: ChangementOrganismeFormation[] = [];

  async hasOrganismeFormation(): Promise<boolean> {
    return this.organismesFormation.size > 0;
  }

  async findOrganismesFormation(): Promise<StoredOrganismeFormation[]> {
    return [...this.organismesFormation.values()];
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
      this.organismesFormation.set(id, { ...organismeFormation, id, isRetire: false });
    }
  }

  async saveCheckedOrganismesFormation(checked: CheckedOrganismeFormation[]): Promise<void> {
    for (const { id, ...suivi } of checked) {
      const organismeFormation = this.organismesFormation.get(id);
      if (organismeFormation) this.organismesFormation.set(id, { ...organismeFormation, ...suivi });
    }
  }

  async markOrganismesFormationRetired(ids: string[]): Promise<void> {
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
