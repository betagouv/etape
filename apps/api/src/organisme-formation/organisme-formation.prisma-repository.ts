import { Injectable } from "@nestjs/common";

import { chunk } from "../common/chunk.js";
import { PrismaService } from "../database/prisma.service.js";
import type { Prisma } from "../generated/prisma/client.ts";
import { OrganismeFormationRepository } from "./organisme-formation.repository.js";
import type {
  ChangementOrganismeFormation,
  CheckedOrganismeFormation,
  SavedOrganismeFormation,
  StoredOrganismeFormation,
} from "./organisme-formation.types.js";

// Un import écrit 157 000 organismes : les 5 s par défaut de Prisma sont pensées pour une requête d'écran.
const TRANSACTION_TIMEOUT_MS = 300_000;

// Prisma garde en mémoire les paramètres de sa centaine de dernières requêtes : par paquets de
// 10 000 lignes, un import en retenait 280 Mo et faisait tomber une API limitée à 384 Mo. Par 500,
// il en retient 45, pour la même durée d'écriture (3 s, mesuré le 2026-11-30).
const SAVE_BATCH_SIZE = 500;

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
          is_qualiopi_vae, is_qualiopi_apprentissage
        )
        select ligne."numeroDeclarationActivite", ligne."previousNumerosDeclarationActivite",
               ligne.denomination, ligne.siret, ligne.adresse, ligne."codePostal", ligne.commune,
               ligne."origineAdresse"::"OrigineAdresse", ligne."codeRegion",
               ligne."statutDiffusion"::"StatutDiffusion", ligne."sireneCheckedAt",
               ligne."isQualiopiActionFormation", ligne."isQualiopiBilanCompetences",
               ligne."isQualiopiVae", ligne."isQualiopiApprentissage"
        from jsonb_to_recordset(${JSON.stringify(batch)}::jsonb) as ligne(
          "numeroDeclarationActivite" text, "previousNumerosDeclarationActivite" text[],
          denomination text, siret text, adresse text, "codePostal" text, commune text,
          "origineAdresse" text, "codeRegion" text, "statutDiffusion" text,
          "sireneCheckedAt" timestamptz(3), "isQualiopiActionFormation" boolean,
          "isQualiopiBilanCompetences" boolean, "isQualiopiVae" boolean,
          "isQualiopiApprentissage" boolean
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
          is_retire                     = false,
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
               excluded.is_qualiopi_apprentissage, false)
      `;
    }
  }

  async saveCheckedOrganismesFormation(checked: CheckedOrganismeFormation[]): Promise<void> {
    // SQL brut : Prisma ne sait pas mettre à jour des lignes en masse avec une valeur par ligne.
    // `updated_at` ne bouge que si l'adresse ou le statut change, pas à chaque vérification.
    await this.client.$executeRaw`
      update organisme_formation
      set adresse           = ligne.adresse,
          code_postal       = ligne."codePostal",
          commune           = ligne.commune,
          origine_adresse   = ligne."origineAdresse"::"OrigineAdresse",
          statut_diffusion  = ligne."statutDiffusion"::"StatutDiffusion",
          sirene_checked_at = ligne."sireneCheckedAt",
          updated_at        = case
            when (organisme_formation.adresse, organisme_formation.code_postal,
                  organisme_formation.commune, organisme_formation.origine_adresse::text,
                  organisme_formation.statut_diffusion::text)
                 is distinct from
                 (ligne.adresse, ligne."codePostal", ligne.commune, ligne."origineAdresse",
                  ligne."statutDiffusion")
            then now()
            else organisme_formation.updated_at
          end
      from jsonb_to_recordset(${JSON.stringify(checked)}::jsonb) as ligne(
        id uuid, adresse text, "codePostal" text, commune text, "origineAdresse" text,
        "statutDiffusion" text, "sireneCheckedAt" timestamptz(3)
      )
      where organisme_formation.id = ligne.id
    `;
  }

  async markOrganismesFormationRetired(ids: string[]): Promise<void> {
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
