import { useWatch, type UseFormReturn } from "react-hook-form";

import { replaceById } from "@/lib/list-by-id";

import type { DemarchesValues } from "../../domain/demarche";
import { isOui } from "../../domain/oui-non";
import { applyPiecesChange, type PieceJustificative } from "../../domain/piece-justificative";
import type { DemarchesBinding } from "../../hooks/use-demarches";
import {
  listDocumentsDemarches,
  type DemarchesTexts,
  type DocumentDemarche,
} from "../domain/document-demarche";

/** Ce que renvoie `useDocumentsDemarches` : ce que « Mes documents » montre des démarches d'un volet, et l'écriture de leurs pièces. */
export interface UseDocumentsDemarchesResult {
  /** Vrai après un « oui » à la question du volet : sans lui, « Mes documents » ne montre rien de ce volet. */
  isAnswerOui: boolean;
  /** Un document par démarche validée ; aucun, et c'est le texte vide qui s'affiche. */
  documents: readonly DocumentDemarche[];
  /** Les pièces d'une démarche, écrites dans le formulaire de son volet. */
  changePieces: (demarcheId: string, pieces: PieceJustificative[]) => void;
}

/**
 * Les justificatifs des démarches d'un volet, vus depuis « Mes documents ». Ils vivent dans le
 * formulaire du volet : un fichier déposé d'un côté se retrouve de l'autre, et un document
 * disparaît avec sa démarche.
 */
export function useDocumentsDemarches<
  TFieldValues extends DemarchesValues<TType>,
  TType extends string,
>(
  form: UseFormReturn<TFieldValues>,
  binding: DemarchesBinding<TFieldValues, TType>,
  texts: DemarchesTexts<TType>,
): UseDocumentsDemarchesResult {
  const answer = useWatch({ control: form.control, compute: binding.readAnswer });
  const demarches = useWatch({
    control: form.control,
    compute: (values: TFieldValues) => values.demarches,
  });

  const changePieces = (demarcheId: string, pieces: PieceJustificative[]): void => {
    const values = form.getValues();
    const demarche = values.demarches.find(({ id }) => id === demarcheId);
    if (!demarche) return;
    binding.setDemarches(
      replaceById(values.demarches, { ...demarche, piecesJustificatives: pieces }),
    );
    // Sans cela, « Valider » remettrait dans la démarche les pièces de sa saisie ; celles que la
    // saisie a gagnées sans être validées y restent.
    if (values.currentDemarcheId !== demarcheId) return;
    const { currentDemarche } = values;
    binding.setCurrentDemarche(
      {
        ...currentDemarche,
        piecesJustificatives: applyPiecesChange(
          currentDemarche.piecesJustificatives,
          demarche.piecesJustificatives,
          pieces,
        ),
      },
      demarcheId,
    );
  };

  return {
    isAnswerOui: isOui(answer),
    documents: listDocumentsDemarches(demarches, texts),
    changePieces,
  };
}
