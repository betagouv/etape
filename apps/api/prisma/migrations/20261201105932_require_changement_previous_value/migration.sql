/*
  Warnings:

  - Made the column `previous_value` on table `changement_organisme_formation` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "changement_organisme_formation" ALTER COLUMN "previous_value" SET NOT NULL;
