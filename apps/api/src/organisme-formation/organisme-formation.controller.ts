import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import {
  searchOrganismesFormation,
  type RouteQuery,
  type RouteResponse,
} from "@etape/api-contract";

import { SessionGuard } from "../auth/session/session.guard.js";
import { toSearchOrganismesFormationResponse } from "./organisme-formation.mapper.js";
import { OrganismeFormationService } from "./organisme-formation.service.js";

/** Réservée aux personnes connectées : chaque frappe du champ de recherche interroge la base. */
@Controller("organisme-formation")
@UseGuards(SessionGuard)
export class OrganismeFormationController {
  constructor(private readonly organismeFormationService: OrganismeFormationService) {}

  @Get()
  async searchOrganismesFormation(
    @Query({ schema: searchOrganismesFormation.query })
    query: RouteQuery<typeof searchOrganismesFormation>,
  ): Promise<RouteResponse<typeof searchOrganismesFormation>> {
    return toSearchOrganismesFormationResponse(
      await this.organismeFormationService.searchOrganismesFormation(query.search),
    );
  }
}
