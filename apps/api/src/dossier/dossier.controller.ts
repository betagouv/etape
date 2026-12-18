import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import {
  createDossier,
  getDossier,
  type RouteBody,
  type RouteParams,
  type RouteResponse,
} from "@etape/api-contract";

import { FrontOfficeGuard } from "../auth/front.guard.js";
import { CurrentAccountId, SessionGuard } from "../auth/session/session.guard.js";
import { toDossierResponse } from "./dossier.mapper.js";
import { DossierService } from "./dossier.service.js";

/** Les dossiers du bénéficiaire connecté au front-office. */
@Controller("dossier")
@UseGuards(FrontOfficeGuard, SessionGuard)
export class DossierController {
  constructor(private readonly dossierService: DossierService) {}

  @Post()
  async createDossier(
    @CurrentAccountId() accountId: string,
    @Body({ schema: createDossier.body }) body: RouteBody<typeof createDossier>,
  ): Promise<RouteResponse<typeof createDossier>> {
    return toDossierResponse(await this.dossierService.createDossier(accountId, body));
  }

  @Get(":id")
  async getDossier(
    @CurrentAccountId() accountId: string,
    @Param({ schema: getDossier.params }) params: RouteParams<typeof getDossier>,
  ): Promise<RouteResponse<typeof getDossier>> {
    return toDossierResponse(await this.dossierService.findDossier(accountId, params.id));
  }
}
