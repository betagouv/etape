import { randomUUID } from "node:crypto";

import type { DossierRepository } from "./dossier.repository.js";
import type { Dossier, NewDossier } from "./dossier.types.js";

/** Double de test : les dossiers en mémoire. Exclu du build (`tsconfig.build.json`). */
export class FakeDossierRepository implements DossierRepository {
  readonly dossiers = new Map<string, Dossier>();

  async createDossier(dossier: NewDossier): Promise<Dossier> {
    const created = { ...dossier, id: randomUUID() };
    this.dossiers.set(created.id, created);
    return created;
  }

  async findDossierById(id: string): Promise<Dossier | null> {
    return this.dossiers.get(id) ?? null;
  }
}
