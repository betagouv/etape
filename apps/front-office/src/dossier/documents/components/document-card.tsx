import {
  PiecesJustificativesField,
  PiecesJustificativesHeader,
} from "../../components/pieces-justificatives-field";
import type { PieceJustificative } from "../../domain/piece-justificative";
import { getStatutDocument } from "../../domain/statut-document";
import type { PiecesJustificativesOptions } from "../../hooks/use-pieces-justificatives";

/** Ce que la carte dit du document : son titre, son aide, et les suites du dépôt et de la suppression. */
export interface DocumentCardTexts {
  title: string;
  description: string;
  /** « Relâchez pour ajouter vos fichiers au calendrier de la formation. » */
  dropLabel?: string;
  /** Sous « Supprimer x.pdf ? », quand la pièce vit aussi dans un autre volet. */
  removalNotice?: string;
}

/** Ce que reçoit `DocumentCard` : les pièces du document, leur mise à jour, ses textes et son statut. */
export interface DocumentCardProps {
  pieces: readonly PieceJustificative[];
  onChange: (pieces: PieceJustificative[]) => void;
  document: DocumentCardTexts;
  /** L'étoile du titre et l'étiquette : « À déposer » puis « Déposé », ou « Facultatif ». */
  isRequired?: boolean;
  options?: PiecesJustificativesOptions;
}

/** Un document à déposer, obligatoire ou facultatif : la carte `upload-file` du kit (page « Document card »). */
export function DocumentCard({
  pieces,
  onChange,
  document: { title, description, dropLabel, removalNotice },
  isRequired = false,
  options,
}: DocumentCardProps) {
  return (
    <PiecesJustificativesField
      pieces={pieces}
      onChange={onChange}
      labels={{ dropLabel, removalNotice }}
      variant="card"
      options={options}
    >
      <PiecesJustificativesHeader
        title={title}
        description={description}
        isRequired={isRequired}
        statut={getStatutDocument(isRequired, pieces.length)}
      />
    </PiecesJustificativesField>
  );
}
