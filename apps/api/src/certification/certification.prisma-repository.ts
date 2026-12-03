import { Injectable } from "@nestjs/common";
import { z } from "zod";

import { PrismaService } from "../database/prisma.service.js";
import type { Prisma } from "../generated/prisma/client.ts";
import { CertificationRepository } from "./certification.repository.js";
import {
  REPERTOIRE_CERTIFICATION,
  type CertificationSearchFilter,
  type CertificationSearchResult,
  type ImportedCertification,
} from "./certification.types.js";

// Un import écrit 31 000 fiches et 68 000 certificateurs : les 5 s par défaut de Prisma sont pensées pour une requête d'écran.
const TRANSACTION_TIMEOUT_MS = 120_000;

// `$queryRaw` ne type pas ce qu'il rend : chaque ligne est vérifiée avant d'entrer dans le module.
const certificationRowsSchema = z.array(
  z.object({
    numeroFiche: z.string(),
    repertoire: z.enum(REPERTOIRE_CERTIFICATION),
    intitule: z.string(),
    abrege: z.string().nullable(),
    niveau: z.int().nullable(),
    certificateurs: z.array(z.object({ siret: z.string().nullable(), nom: z.string() })),
    certificationCount: z.int(),
  }),
);

@Injectable()
export class PrismaCertificationRepository extends CertificationRepository {
  // Dans une transaction, les requêtes passent par le client de la transaction.
  private client: Prisma.TransactionClient;

  constructor(private readonly prisma: PrismaService) {
    super();
    this.client = prisma;
  }

  transaction<T>(run: (repository: CertificationRepository) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      (transaction) => {
        const repository = new PrismaCertificationRepository(this.prisma);
        repository.client = transaction;
        return run(repository);
      },
      { timeout: TRANSACTION_TIMEOUT_MS },
    );
  }

  async searchCertifications(
    words: string[],
    { statut, isCertificateurInactif }: CertificationSearchFilter,
    limit: number,
  ): Promise<CertificationSearchResult> {
    const [firstWord = ""] = words;

    // SQL brut : Prisma ne sait pas appeler `unaccent`. L'abrégé précède l'intitulé, comme à l'écran
    // (« BP Boulanger »), pour la recherche et pour le tri. Les jokers de `like` sont échappés après
    // `unaccent`, qui rend « ％ » en « % » : échappé avant, il redeviendrait un joker.
    const result = await this.client.$queryRaw`
      select certification.numero_fiche as "numeroFiche",
             certification.repertoire::text as repertoire,
             certification.intitule, certification.abrege,
             certification.niveau::int as niveau,
             certificateurs.list as certificateurs,
             count(*) over ()::int as "certificationCount"
      from certification
      join lateral (
        select jsonb_agg(jsonb_build_object('siret', siret, 'nom', nom) order by nom) as list
        from certificateur
        where certificateur.certification_id = certification.id
          and certificateur.is_inactif = ${isCertificateurInactif}
      ) as certificateurs on certificateurs.list is not null
      where certification.statut = ${statut}::"StatutCertification"
        and lower(unaccent(concat_ws(' ', certification.numero_fiche, certification.abrege,
                                     certification.intitule)))
            like all (
              select '%' || regexp_replace(lower(unaccent(word)), '([\\\\%_])', '\\\\\\1', 'g')
                         || '%'
              from unnest(${words}::text[]) as word
            )
      order by lower(unaccent(concat_ws(' ', certification.abrege, certification.intitule)))
                 like regexp_replace(lower(unaccent(${firstWord})), '([\\\\%_])', '\\\\\\1', 'g')
                      || '%' desc,
               lower(unaccent(concat_ws(' ', certification.abrege, certification.intitule))),
               certification.numero_fiche
      limit ${limit}
    `;
    const rows = certificationRowsSchema.parse(result);

    return {
      certificationCount: rows[0]?.certificationCount ?? 0,
      certifications: rows.map(
        ({ numeroFiche, repertoire, intitule, abrege, niveau, certificateurs }) => ({
          numeroFiche,
          repertoire,
          intitule,
          abrege,
          niveau,
          certificateurs,
        }),
      ),
    };
  }

  async hasCertification(): Promise<boolean> {
    return (await this.client.certification.findFirst({ select: { id: true } })) !== null;
  }

  countCertifications(): Promise<number> {
    return this.client.certification.count();
  }

  countCertificateurs(): Promise<number> {
    return this.client.certificateur.count();
  }

  async saveCertifications(certifications: ImportedCertification[]): Promise<void> {
    const rows = JSON.stringify(
      certifications.map(({ numeroFiche, repertoire, intitule, abrege, niveau, statut }) => ({
        numeroFiche,
        repertoire,
        intitule,
        abrege,
        niveau,
        statut,
      })),
    );

    // SQL brut : Prisma ne sait pas créer ou mettre à jour des lignes en masse. Le `where` final ne
    // touche que les lignes qui changent : `updated_at` date leur dernière modification réelle.
    await this.client.$executeRaw`
      insert into certification (numero_fiche, repertoire, intitule, abrege, niveau, statut)
      select row."numeroFiche", row.repertoire::"RepertoireCertification", row.intitule,
             row.abrege, row.niveau, row.statut::"StatutCertification"
      from jsonb_to_recordset(${rows}::jsonb) as row(
        "numeroFiche" text, repertoire text, intitule text, abrege text, niveau smallint, statut text
      )
      on conflict (numero_fiche) do update set
        repertoire = excluded.repertoire,
        intitule   = excluded.intitule,
        abrege     = excluded.abrege,
        niveau     = excluded.niveau,
        statut     = excluded.statut,
        updated_at = now()
      where (certification.repertoire, certification.intitule, certification.abrege,
             certification.niveau, certification.statut)
            is distinct from
            (excluded.repertoire, excluded.intitule, excluded.abrege, excluded.niveau,
             excluded.statut)
    `;
  }

  async saveCertificateurs(certifications: ImportedCertification[]): Promise<void> {
    // SQL brut, comme `saveCertifications`.
    await this.client.$executeRaw`
      insert into certificateur (certification_id, siret, nom, is_inactif)
      select certification.id, row.siret, row.nom, row."isInactif"
      from jsonb_to_recordset(${toCertificateurRows(certifications)}::jsonb) as row(
        "numeroFiche" text, siret text, nom text, "isInactif" boolean
      )
      join certification on certification.numero_fiche = row."numeroFiche"
      on conflict (certification_id, siret, nom) do update set
        is_inactif = excluded.is_inactif,
        updated_at = now()
      where certificateur.is_inactif is distinct from excluded.is_inactif
    `;
  }

  async deleteCertificateursExcept(certifications: ImportedCertification[]): Promise<void> {
    const numerosFiche = certifications.map(({ numeroFiche }) => numeroFiche);

    // SQL brut : une suppression par certificateur absent, que Prisma n'exprime pas en une requête.
    // `coalesce` : avec un SIRET nul, `not in` ne retirerait jamais la ligne.
    await this.client.$executeRaw`
      delete from certificateur
      using certification
      where certification.id = certificateur.certification_id
        and certification.numero_fiche = any(${numerosFiche}::text[])
        and (certification.numero_fiche, coalesce(certificateur.siret, ''), certificateur.nom) not in (
          select row."numeroFiche", coalesce(row.siret, ''), row.nom
          from jsonb_to_recordset(${toCertificateurRows(certifications)}::jsonb) as row(
            "numeroFiche" text, siret text, nom text
          )
        )
    `;
  }
}

function toCertificateurRows(certifications: ImportedCertification[]): string {
  return JSON.stringify(
    certifications.flatMap(({ numeroFiche, certificateurs }) =>
      certificateurs.map(({ siret, nom, isInactif }) => ({ numeroFiche, siret, nom, isInactif })),
    ),
  );
}
