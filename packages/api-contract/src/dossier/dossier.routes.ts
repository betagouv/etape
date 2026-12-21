import type { RouteDefinition } from "../route-definition.js";
import { CreateDossierBodySchema, DossierParamsSchema, DossierSchema } from "./dossier.schemas.js";

export const createDossier = {
  method: "POST",
  path: "/dossier",
  body: CreateDossierBodySchema,
  response: DossierSchema,
} as const satisfies RouteDefinition;

export const getDossier = {
  method: "GET",
  path: "/dossier/:id",
  params: DossierParamsSchema,
  response: DossierSchema,
} as const satisfies RouteDefinition;
