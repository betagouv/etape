import { Module } from "@nestjs/common";

import { AuthModule } from "../auth/auth.module.js";
import { StorageModule } from "../storage/storage.module.js";
import { PieceJustificativeController } from "./piece-justificative.controller.js";
import { PieceJustificativeService } from "./piece-justificative.service.js";

@Module({
  imports: [AuthModule, StorageModule],
  controllers: [PieceJustificativeController],
  providers: [PieceJustificativeService],
})
export class PieceJustificativeModule {}
