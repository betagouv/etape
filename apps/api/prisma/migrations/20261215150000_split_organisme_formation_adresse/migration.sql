-- La colonne `adresse` ne portait que la voie, numéro compris. `voie` la remplace, et l'adresse
-- gagne les autres champs de la forme commune. `adresse` reste écrite le temps que l'ancien code
-- puisse encore tourner (architecture-api.md, décision 10) : une migration suivante la supprimera.
ALTER TABLE "organisme_formation" ADD COLUMN     "voie" TEXT,
ADD COLUMN     "numero_voie" TEXT,
ADD COLUMN     "complement_adresse" TEXT,
ADD COLUMN     "code_commune" TEXT,
ADD COLUMN     "is_etranger" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "pays" TEXT,
ADD COLUMN     "code_pays" TEXT;

-- Une adresse venue de Sirene tenait en trois colonnes, numéro et voie collés, sans complément ni
-- code commune. Elle est vidée plutôt que découpée : l'import suivant la redemande à Sirene, et ce
-- premier renseignement n'entre pas au journal des changements. Un organisme retiré garde la
-- sienne : l'import ne le redemande plus.
UPDATE "organisme_formation"
SET "adresse" = NULL,
    "code_postal" = NULL,
    "commune" = NULL,
    "origine_adresse" = NULL,
    "sirene_checked_at" = NULL
WHERE "origine_adresse" = 'SIRENE' AND NOT "is_retire";

UPDATE "organisme_formation" SET "voie" = "adresse" WHERE "adresse" IS NOT NULL;
