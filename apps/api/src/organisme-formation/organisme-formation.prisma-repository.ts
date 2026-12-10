import { Injectable } from "@nestjs/common";
import { z } from "zod";

import { chunk } from "../common/chunk.js";
import { PrismaService } from "../database/prisma.service.js";
import { STATUT_DIFFUSION } from "../etablissement/etablissement.types.js";
import { Prisma } from "../generated/prisma/client.ts";
import { OrganismeFormationRepository } from "./organisme-formation.repository.js";
import type {
  ChangementOrganismeFormation,
  CheckedOrganismeFormation,
  OrganismeFormationSearchResult,
  SavedOrganismeFormation,
  StoredOrganismeFormation,
} from "./organisme-formation.types.js";

// Un import écrit 157 000 organismes : les 5 s par défaut de Prisma sont pensées pour une requête d'écran.
const TRANSACTION_TIMEOUT_MS = 300_000;

// Prisma garde en mémoire les paramètres de sa centaine de dernières requêtes : par paquets de
// 10 000 lignes, un import en retenait 280 Mo et faisait tomber une API limitée à 384 Mo. Par 500,
// il en retient 45, pour la même durée d'écriture (3 s, mesuré le 2026-11-30).
const SAVE_BATCH_SIZE = 500;

// Le texte qu'indexe `organisme_formation_search_idx` : PostgreSQL ne se sert de l'index que si
// l'expression est celle de la migration, au mot près.
const SEARCH_TEXT = Prisma.sql`lower(immutable_unaccent(
  denomination || ' ' || coalesce(commune, '') || ' ' || coalesce(code_postal, '') || ' ' ||
  siret || ' ' || numero_declaration_activite
))`;

const SORT_TEXT = Prisma.sql`lower(immutable_unaccent(denomination))`;

// `$queryRaw` ne type pas ce qu'il rend : chaque ligne est vérifiée avant d'entrer dans le module.
const organismeFormationRowsSchema = z.array(
  z.object({
    numeroDeclarationActivite: z.string(),
    siret: z.string(),
    denomination: z.string(),
    adresse: z.string().nullable(),
    codePostal: z.string().nullable(),
    commune: z.string().nullable(),
    statutDiffusion: z.enum(STATUT_DIFFUSION).nullable(),
    isQualiopiActionFormation: z.boolean(),
    organismeFormationCount: z.int(),
  }),
);

@Injectable()
export class PrismaOrganismeFormationRepository extends OrganismeFormationRepository {
  // Dans une transaction, les requêtes passent par le client de la transaction.
  private client: Prisma.TransactionClient;

  constructor(private readonly prisma: PrismaService) {
    super();
    this.client = prisma;
  }

  transaction<T>(run: (repository: OrganismeFormationRepository) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      (transaction) => {
        const repository = new PrismaOrganismeFormationRepository(this.prisma);
        repository.client = transaction;
        return run(repository);
      },
      { timeout: TRANSACTION_TIMEOUT_MS },
    );
  }

  async searchOrganismesFormation(
    words: string[],
    { isRetire }: { isRetire: boolean },
    limit: number,
  ): Promise<OrganismeFormationSearchResult> {
    const [firstWord = ""] = words;
    const matchesEveryWord = Prisma.join(
      words.map(
        (word) =>
          Prisma.sql`${SEARCH_TEXT} like '%'
            || regexp_replace(lower(immutable_unaccent(${word})), '([\\\\%_])', '\\\\\\1', 'g')
            || '%'`,
      ),
      " and ",
    );

    // SQL brut : Prisma ne sait ni retirer les accents ni se servir d'un index trigramme. Un `like`
    // par mot, et non `like all` : l'index ne sert que pour un motif connu au moment du plan. Les
    // jokers de `like` sont échappés après `immutable_unaccent`, qui rend « ％ » en « % » : échappé
    // avant, il redeviendrait un joker.
    const result = await this.client.$queryRaw`
      select numero_declaration_activite as "numeroDeclarationActivite", siret, denomination,
             adresse, code_postal as "codePostal", commune,
             statut_diffusion::text as "statutDiffusion",
             is_qualiopi_action_formation as "isQualiopiActionFormation",
             count(*) over ()::int as "organismeFormationCount"
      from organisme_formation
      where is_retire = ${isRetire}
        and ${matchesEveryWord}
      order by ${SORT_TEXT}
                 like regexp_replace(lower(immutable_unaccent(${firstWord})), '([\\\\%_])', '\\\\\\1', 'g')
                      || '%' desc,
               ${SORT_TEXT}, commune, numero_declaration_activite
      limit ${limit}
    `;
    const rows = organismeFormationRowsSchema.parse(result);

    return {
      organismeFormationCount: rows[0]?.organismeFormationCount ?? 0,
      organismesFormation: rows.map((row) => ({
        numeroDeclarationActivite: row.numeroDeclarationActivite,
        siret: row.siret,
        denomination: row.denomination,
        adresse: row.adresse,
        codePostal: row.codePostal,
        commune: row.commune,
        statutDiffusion: row.statutDiffusion,
        isQualiopiActionFormation: row.isQualiopiActionFormation,
      })),
    };
  }

  async hasOrganismeFormation(): Promise<boolean> {
    return (await this.client.organismeFormation.findFirst({ select: { id: true } })) !== null;
  }

  findOrganismesFormation(): Promise<StoredOrganismeFormation[]> {
    return this.client.organismeFormation.findMany({
      select: {
        id: true,
        numeroDeclarationActivite: true,
        siret: true,
        adresse: true,
        codePostal: true,
        commune: true,
        origineAdresse: true,
        statutDiffusion: true,
        sireneCheckedAt: true,
        isRetire: true,
      },
    });
  }

  async renumberOrganismeFormation(id: string, numeroDeclarationActivite: string): Promise<void> {
    await this.client.organismeFormation.update({
      where: { id },
      data: { numeroDeclarationActivite, updatedAt: new Date() },
    });
  }

  async saveOrganismesFormation(organismesFormation: SavedOrganismeFormation[]): Promise<void> {
    for (const batch of chunk(organismesFormation, SAVE_BATCH_SIZE)) {
      // SQL brut : Prisma ne sait pas créer ou mettre à jour des lignes en masse. Le `where` final ne
      // touche que les lignes qui changent : `updated_at` date leur dernière modification réelle.
      await this.client.$executeRaw`
        insert into organisme_formation (
          numero_declaration_activite, previous_numeros_declaration_activite, denomination, siret,
          adresse, code_postal, commune, origine_adresse, code_region, statut_diffusion,
          sirene_checked_at, is_qualiopi_action_formation, is_qualiopi_bilan_competences,
          is_qualiopi_vae, is_qualiopi_apprentissage, is_retire
        )
        select saved."numeroDeclarationActivite", saved."previousNumerosDeclarationActivite",
               saved.denomination, saved.siret, saved.adresse, saved."codePostal", saved.commune,
               saved."origineAdresse"::"OrigineAdresse", saved."codeRegion",
               saved."statutDiffusion"::"StatutDiffusion", saved."sireneCheckedAt",
               saved."isQualiopiActionFormation", saved."isQualiopiBilanCompetences",
               saved."isQualiopiVae", saved."isQualiopiApprentissage", saved."isRetire"
        from jsonb_to_recordset(${JSON.stringify(batch)}::jsonb) as saved(
          "numeroDeclarationActivite" text, "previousNumerosDeclarationActivite" text[],
          denomination text, siret text, adresse text, "codePostal" text, commune text,
          "origineAdresse" text, "codeRegion" text, "statutDiffusion" text,
          "sireneCheckedAt" timestamptz(3), "isQualiopiActionFormation" boolean,
          "isQualiopiBilanCompetences" boolean, "isQualiopiVae" boolean,
          "isQualiopiApprentissage" boolean, "isRetire" boolean
        )
        on conflict (numero_declaration_activite) do update set
          previous_numeros_declaration_activite = excluded.previous_numeros_declaration_activite,
          denomination                  = excluded.denomination,
          siret                         = excluded.siret,
          adresse                       = excluded.adresse,
          code_postal                   = excluded.code_postal,
          commune                       = excluded.commune,
          origine_adresse               = excluded.origine_adresse,
          code_region                   = excluded.code_region,
          statut_diffusion              = excluded.statut_diffusion,
          sirene_checked_at             = excluded.sirene_checked_at,
          is_qualiopi_action_formation  = excluded.is_qualiopi_action_formation,
          is_qualiopi_bilan_competences = excluded.is_qualiopi_bilan_competences,
          is_qualiopi_vae               = excluded.is_qualiopi_vae,
          is_qualiopi_apprentissage     = excluded.is_qualiopi_apprentissage,
          is_retire                     = excluded.is_retire,
          updated_at                    = now()
        where (organisme_formation.previous_numeros_declaration_activite,
               organisme_formation.denomination, organisme_formation.siret,
               organisme_formation.adresse, organisme_formation.code_postal,
               organisme_formation.commune, organisme_formation.origine_adresse,
               organisme_formation.code_region, organisme_formation.statut_diffusion,
               organisme_formation.sirene_checked_at,
               organisme_formation.is_qualiopi_action_formation,
               organisme_formation.is_qualiopi_bilan_competences,
               organisme_formation.is_qualiopi_vae,
               organisme_formation.is_qualiopi_apprentissage, organisme_formation.is_retire)
              is distinct from
              (excluded.previous_numeros_declaration_activite, excluded.denomination,
               excluded.siret, excluded.adresse, excluded.code_postal, excluded.commune,
               excluded.origine_adresse, excluded.code_region, excluded.statut_diffusion,
               excluded.sirene_checked_at, excluded.is_qualiopi_action_formation,
               excluded.is_qualiopi_bilan_competences, excluded.is_qualiopi_vae,
               excluded.is_qualiopi_apprentissage, excluded.is_retire)
      `;
    }
  }

  async saveCheckedOrganismesFormation(checked: CheckedOrganismeFormation[]): Promise<void> {
    // SQL brut : Prisma ne sait pas mettre à jour des lignes en masse avec une valeur par ligne.
    // `updated_at` ne bouge que si l'adresse ou le statut change, pas à chaque vérification.
    await this.client.$executeRaw`
      update organisme_formation
      set adresse           = checked.adresse,
          code_postal       = checked."codePostal",
          commune           = checked.commune,
          origine_adresse   = checked."origineAdresse"::"OrigineAdresse",
          statut_diffusion  = checked."statutDiffusion"::"StatutDiffusion",
          sirene_checked_at = checked."sireneCheckedAt",
          updated_at        = case
            when (organisme_formation.adresse, organisme_formation.code_postal,
                  organisme_formation.commune, organisme_formation.origine_adresse::text,
                  organisme_formation.statut_diffusion::text)
                 is distinct from
                 (checked.adresse, checked."codePostal", checked.commune, checked."origineAdresse",
                  checked."statutDiffusion")
            then now()
            else organisme_formation.updated_at
          end
      from jsonb_to_recordset(${JSON.stringify(checked)}::jsonb) as checked(
        id uuid, adresse text, "codePostal" text, commune text, "origineAdresse" text,
        "statutDiffusion" text, "sireneCheckedAt" timestamptz(3)
      )
      where organisme_formation.id = checked.id
    `;
  }

  async markOrganismesFormationRetire(ids: string[]): Promise<void> {
    // SQL brut : un `in` de Prisma passe un paramètre par identifiant, et PostgreSQL en refuse plus de 32 767.
    await this.client.$executeRaw`
      update organisme_formation
      set is_retire = true, updated_at = now()
      where id = any(${ids}::uuid[])
    `;
  }

  async saveChangements(changements: ChangementOrganismeFormation[]): Promise<void> {
    await this.client.changementOrganismeFormation.createMany({ data: changements });
  }
}
