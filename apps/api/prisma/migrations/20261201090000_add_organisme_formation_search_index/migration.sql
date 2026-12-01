-- Recherche d'un organisme de formation parmi 157 000 : sans index, 60 à 270 ms par frappe.
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- `unaccent` est déclarée STABLE, ce qu'un index refuse. Avec son dictionnaire nommé, son résultat
-- ne dépend plus de la configuration de la session : elle peut être dite IMMUTABLE.
CREATE FUNCTION immutable_unaccent(text) RETURNS text
  LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
  AS $$ SELECT public.unaccent('public.unaccent'::regdictionary, $1) $$;

-- Index sur une expression, que Prisma ne sait pas décrire dans `schema.prisma` : le texte cherché
-- par `PrismaOrganismeFormationRepository.searchOrganismesFormation`, à l'identique.
CREATE INDEX "organisme_formation_search_idx" ON "organisme_formation" USING gin (
  lower(immutable_unaccent(
    denomination || ' ' || coalesce(commune, '') || ' ' || coalesce(code_postal, '') || ' ' ||
    siret || ' ' || numero_declaration_activite
  )) gin_trgm_ops
);
