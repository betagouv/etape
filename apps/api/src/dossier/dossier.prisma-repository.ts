import { Injectable } from "@nestjs/common";

import { PrismaService } from "../database/prisma.service.js";
import type { Dossier as DossierRow } from "../generated/prisma/client.ts";
import { DossierRepository } from "./dossier.repository.js";
import type { Dossier, NewDossier } from "./dossier.types.js";

@Injectable()
export class PrismaDossierRepository extends DossierRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async createDossier(dossier: NewDossier): Promise<Dossier> {
    return toDossier(
      await this.prisma.dossier.create({
        data: {
          accountId: dossier.accountId,
          typeProjet: dossier.typeProjet,
          statut: dossier.statut,
          emailConseiller: dossier.emailConseiller,
        },
      }),
    );
  }

  async findDossierById(id: string): Promise<Dossier | null> {
    const row = await this.prisma.dossier.findUnique({ where: { id } });
    return row && toDossier(row);
  }
}

function toDossier(row: DossierRow): Dossier {
  return {
    id: row.id,
    accountId: row.accountId,
    typeProjet: row.typeProjet,
    statut: row.statut,
    emailConseiller: row.emailConseiller ?? undefined,
  };
}
