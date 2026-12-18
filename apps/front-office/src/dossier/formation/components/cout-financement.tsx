import type { UseFormReturn } from "react-hook-form";

import { CharacterCountField } from "../../components/character-count-field";
import { DocumentObligatoireField } from "../../documents/components/document-obligatoire-field";
import { LONGUEUR_MAX_TEXTE } from "../../domain/longueur-max-texte";
import { DOCUMENTS_FORMATION } from "../domain/documents-formation";
import { useCoutFinancement } from "../hooks/use-cout-financement";
import { FORMATION_FIELD, FORMATION_FIELD_LABEL, type FormationFormData } from "../schema";
import { Financements } from "./financements";
import { MontantField } from "./montant-field";
import { RecapitulatifCard } from "./recapitulatif-card";

/** Ce que reçoit `CoutFinancement` : le formulaire du volet. */
export interface CoutFinancementProps {
  form: UseFormReturn<FormationFormData>;
}

/**
 * Les champs de « Coût et financement » : les frais, le devis, les financements demandés, le
 * récapitulatif et, tant qu'il reste quelque chose à charge, la façon de le financer (maquettes
 * 01 et 13).
 */
export function CoutFinancement({ form }: CoutFinancementProps) {
  const { financements, recapitulatif, hasResteACharge, syncFinancementResteACharge } =
    useCoutFinancement(form);

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <MontantField
          name={FORMATION_FIELD.FRAIS_PEDAGOGIQUES}
          control={form.control}
          description="Montant indiqué sur le devis"
          required
          onLeave={syncFinancementResteACharge}
        />

        <MontantField
          name={FORMATION_FIELD.FRAIS_INSCRIPTION}
          control={form.control}
          description="Laissez vide s’il n’y en a pas"
          onLeave={syncFinancementResteACharge}
        />
      </div>

      <DocumentObligatoireField document={DOCUMENTS_FORMATION.DEVIS} />

      <Financements control={form.control} state={financements} />

      <RecapitulatifCard recapitulatif={recapitulatif} />

      {hasResteACharge && (
        <CharacterCountField
          name={FORMATION_FIELD.FINANCEMENT_RESTE_A_CHARGE}
          control={form.control}
          label={FORMATION_FIELD_LABEL.financementResteACharge}
          required
          description="Épargne personnelle, paiement en plusieurs fois, aide d’un proche…"
          maxLength={LONGUEUR_MAX_TEXTE}
        />
      )}

      <CharacterCountField
        name={FORMATION_FIELD.AUTRES_FRAIS}
        control={form.control}
        label={FORMATION_FIELD_LABEL.autresFrais}
        description="Déplacements, hébergement, garde d’enfants… et comment vous les prendrez en charge."
        maxLength={LONGUEUR_MAX_TEXTE}
      />
    </>
  );
}
