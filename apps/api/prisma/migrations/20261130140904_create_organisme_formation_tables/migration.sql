-- CreateEnum
CREATE TYPE "OrigineAdresse" AS ENUM ('LISTE_PUBLIQUE', 'SIRENE');

-- CreateEnum
CREATE TYPE "StatutDiffusion" AS ENUM ('DIFFUSIBLE', 'PARTIELLE');

-- CreateEnum
CREATE TYPE "TypeChangementOrganismeFormation" AS ENUM ('NUMERO_DECLARATION_ACTIVITE', 'SIRET', 'ADRESSE', 'STATUT_DIFFUSION');

-- CreateTable
CREATE TABLE "organisme_formation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "numero_declaration_activite" TEXT NOT NULL,
    "previous_numeros_declaration_activite" TEXT[],
    "denomination" TEXT NOT NULL,
    "siret" TEXT NOT NULL,
    "adresse" TEXT,
    "code_postal" TEXT,
    "commune" TEXT,
    "origine_adresse" "OrigineAdresse",
    "code_region" TEXT NOT NULL,
    "statut_diffusion" "StatutDiffusion",
    "sirene_checked_at" TIMESTAMPTZ(3),
    "is_qualiopi_action_formation" BOOLEAN NOT NULL,
    "is_qualiopi_bilan_competences" BOOLEAN NOT NULL,
    "is_qualiopi_vae" BOOLEAN NOT NULL,
    "is_qualiopi_apprentissage" BOOLEAN NOT NULL,
    "is_retire" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organisme_formation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "changement_organisme_formation" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organisme_formation_id" UUID NOT NULL,
    "type_changement" "TypeChangementOrganismeFormation" NOT NULL,
    "previous_value" TEXT,
    "new_value" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "changement_organisme_formation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organisme_formation_numero_declaration_activite_key" ON "organisme_formation"("numero_declaration_activite");

-- CreateIndex
CREATE INDEX "changement_organisme_formation_organisme_formation_id_idx" ON "changement_organisme_formation"("organisme_formation_id");

-- AddForeignKey
ALTER TABLE "changement_organisme_formation" ADD CONSTRAINT "changement_organisme_formation_organisme_formation_id_fkey" FOREIGN KEY ("organisme_formation_id") REFERENCES "organisme_formation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
