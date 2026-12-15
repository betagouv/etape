-- La colonne `adresse` ne portait que la voie : elle en prend le nom, et l'adresse gagne les autres
-- champs de la forme commune.
ALTER TABLE "organisme_formation" RENAME COLUMN "adresse" TO "voie";

-- AlterTable
ALTER TABLE "organisme_formation" ADD COLUMN     "numero_voie" TEXT,
ADD COLUMN     "complement_adresse" TEXT,
ADD COLUMN     "code_commune" TEXT,
ADD COLUMN     "is_etranger" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pays" TEXT,
ADD COLUMN     "code_pays" TEXT;

-- Une adresse venue de Sirene tenait en trois colonnes, numéro et voie collés, sans complément ni
-- code commune. Elle est vidée plutôt que découpée : l'import suivant la redemande à Sirene, et ce
-- premier renseignement n'entre pas au journal des changements.
UPDATE "organisme_formation"
SET "voie" = NULL,
    "code_postal" = NULL,
    "commune" = NULL,
    "origine_adresse" = NULL,
    "sirene_checked_at" = NULL
WHERE "origine_adresse" = 'SIRENE';
