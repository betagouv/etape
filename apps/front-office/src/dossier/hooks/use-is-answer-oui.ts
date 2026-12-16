import { useWatch, type Control, type FieldValues } from "react-hook-form";

import { isOui, type OuiNon } from "../domain/oui-non";

/**
 * Vrai après un « oui » à la question d'un volet. Calculé dans l'abonnement : qui le lit n'est
 * re-rendu que lorsque ce « oui » arrive ou s'en va.
 */
export function useIsAnswerOui<TFieldValues extends FieldValues>(
  control: Control<TFieldValues>,
  readAnswer: (values: TFieldValues) => OuiNon | undefined,
): boolean {
  return useWatch({ control, compute: (values: TFieldValues) => isOui(readAnswer(values)) });
}
