import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { STATUT_DOSSIER, type CreateDossierBody } from "@etape/api-contract";

import { DossierRepository } from "./dossier.repository.js";
import type { Dossier } from "./dossier.types.js";

@Injectable()
export class DossierService {
  constructor(private readonly dossierRepository: DossierRepository) {}

  /** Un bénéficiaire peut créer autant de dossiers qu'il veut, du même type ou non (ticket 237). */
  async createDossier(accountId: string, creation: CreateDossierBody): Promise<Dossier> {
    return this.dossierRepository.createDossier({
      accountId,
      typeProjet: creation.typeProjet,
      emailConseiller: creation.emailConseiller,
      statut: STATUT_DOSSIER.BROUILLON,
    });
  }

  /** Un dossier n'est lisible que par le compte qui l'a créé. */
  async findDossier(accountId: string, id: string): Promise<Dossier> {
    const dossier = await this.dossierRepository.findDossierById(id);

    if (!dossier) throw new NotFoundException("Dossier introuvable.");
    if (dossier.accountId !== accountId) throw new ForbiddenException("Accès refusé.");

    return dossier;
  }
}
