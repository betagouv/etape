import type { RouteDefinition } from "../route-definition.js";
import {
  SearchOrganismesFormationQuerySchema,
  SearchOrganismesFormationResponseSchema,
} from "./organisme-formation.schemas.js";

export const searchOrganismesFormation = {
  method: "GET",
  path: "/organisme-formation",
  query: SearchOrganismesFormationQuerySchema,
  response: SearchOrganismesFormationResponseSchema,
} as const satisfies RouteDefinition;
