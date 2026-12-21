-- CreateEnum
CREATE TYPE "TypeProjet" AS ENUM ('FORMATION', 'CREATION_REPRISE_ENTREPRISE');

-- CreateEnum
CREATE TYPE "StatutDossier" AS ENUM ('BROUILLON');

-- CreateTable
CREATE TABLE "dossier" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "account_id" UUID NOT NULL,
    "type_projet" "TypeProjet" NOT NULL,
    "statut" "StatutDossier" NOT NULL,
    "email_conseiller" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dossier_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dossier_account_id_idx" ON "dossier"("account_id");

-- AddForeignKey
ALTER TABLE "dossier" ADD CONSTRAINT "dossier_account_id_fkey" FOREIGN KEY ("account_id") REFERENCES "account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
