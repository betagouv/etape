import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { EtablissementModule } from "../etablissement/etablissement.module.js";
import { ListePubliqueClient } from "./liste-publique.client.js";
import { OrganismeFormationController } from "./organisme-formation.controller.js";
import { PrismaOrganismeFormationRepository } from "./organisme-formation.prisma-repository.js";
import { OrganismeFormationRepository } from "./organisme-formation.repository.js";
import { OrganismeFormationService } from "./organisme-formation.service.js";
import { OrganismeFormationSyncTask } from "./organisme-formation.task.js";

@Module({
  imports: [AuthModule, EtablissementModule],
  controllers: [OrganismeFormationController],
  providers: [
    ListePubliqueClient,
    OrganismeFormationService,
    OrganismeFormationSyncTask,
    { provide: OrganismeFormationRepository, useClass: PrismaOrganismeFormationRepository },
  ],
})
export class OrganismeFormationModule {}
