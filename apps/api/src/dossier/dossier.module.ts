import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { DossierController } from "./dossier.controller.js";
import { PrismaDossierRepository } from "./dossier.prisma-repository.js";
import { DossierRepository } from "./dossier.repository.js";
import { DossierService } from "./dossier.service.js";

@Module({
  imports: [AuthModule],
  controllers: [DossierController],
  providers: [DossierService, { provide: DossierRepository, useClass: PrismaDossierRepository }],
})
export class DossierModule {}
