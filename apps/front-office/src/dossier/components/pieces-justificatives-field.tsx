import { useId, type ReactNode, type Ref } from "react";
import { CircleAlertIcon, CircleCheckIcon, type LucideIcon } from "lucide-react";

import { Alert, AlertActions, AlertDescription, AlertTitle } from "@etape/ui/components/alert";
import { Button } from "@etape/ui/components/button";
import {
  FileUpload,
  FileUploadDescription,
  FileUploadHeader,
  FileUploadHeading,
  FileUploadList,
  FileUploadTitle,
  FileUploadTrigger,
  type FileUploadVariant,
} from "@etape/ui/components/file-upload";
import { StatusRegion } from "@etape/ui/components/status-region";
import { Tag, type TagStatus } from "@etape/ui/components/tag";
import { joinIds } from "@etape/ui/lib/join-ids";

import {
  ACCEPT_PIECE_JUSTIFICATIVE,
  formatRemovalQuestion,
  type PieceJustificative,
} from "../domain/piece-justificative";
import { STATUT_DOCUMENT, type StatutDocument } from "../domain/statut-document";
import { FACULTATIF_LABEL } from "../domain/statut-volet";
import {
  usePiecesJustificatives,
  type PiecesJustificativesOptions,
} from "../hooks/use-pieces-justificatives";
import { PieceJustificativeItem } from "./piece-justificative-item";
import { PieceRejections } from "./piece-rejections";

interface StatutDocumentUi {
  label: string;
  status: TagStatus;
  Icon?: LucideIcon;
}

const STATUT_DOCUMENT_UI: Record<StatutDocument, StatutDocumentUi> = {
  [STATUT_DOCUMENT.A_DEPOSER]: { label: "À déposer", status: "warning" },
  [STATUT_DOCUMENT.DEPOSE]: { label: "Déposé", status: "success", Icon: CircleCheckIcon },
  [STATUT_DOCUMENT.FACULTATIF]: { label: FACULTATIF_LABEL, status: "neutral" },
};

const DEFAULT_DROP_LABEL = "Relâchez pour ajouter vos fichiers";

/** Ce que reçoit `PiecesJustificativesHeader` : le titre du document, son aide et, dans une carte, son statut. */
export interface PiecesJustificativesHeaderProps {
  title: string;
  description: string;
  isRequired?: boolean;
  /** L'étiquette d'un document demandé (« Mes documents ») ; sans elle, l'en-tête n'en a pas. */
  statut?: StatutDocument;
}

/** L'en-tête d'un document demandé : son titre, étoilé s'il est obligatoire, son aide et son statut. */
export function PiecesJustificativesHeader({
  title,
  description,
  isRequired = false,
  statut,
}: PiecesJustificativesHeaderProps) {
  const statutUi = statut && STATUT_DOCUMENT_UI[statut];

  return (
    <FileUploadHeader>
      <FileUploadHeading>
        <FileUploadTitle required={isRequired}>{title}</FileUploadTitle>
        <FileUploadDescription>{description}</FileUploadDescription>
      </FileUploadHeading>
      {statutUi && (
        <Tag status={statutUi.status} size="sm">
          {statutUi.Icon && <statutUi.Icon aria-hidden="true" />}
          {statutUi.label}
        </Tag>
      )}
    </FileUploadHeader>
  );
}

/** Ce que reçoit `PiecesJustificativesTrigger` : l'invitation à relâcher les fichiers, et de quoi y placer le focus. */
export interface PiecesJustificativesTriggerProps {
  dropLabel: string;
  ref?: Ref<HTMLButtonElement>;
}

/** « Ajouter un fichier » et l'invitation à glisser-déposer, communs à tous les dépôts de pièces. */
export function PiecesJustificativesTrigger({ dropLabel, ref }: PiecesJustificativesTriggerProps) {
  return (
    <FileUploadTrigger
      ref={ref}
      label="Ajouter un fichier"
      hint="ou glissez vos fichiers ici"
      dropLabel={dropLabel}
    />
  );
}

/** Les textes du dépôt : l'invitation à relâcher les fichiers et la suite de la confirmation. */
export interface PiecesJustificativesLabels {
  /** « Relâchez pour ajouter vos fichiers au calendrier de la formation. » */
  dropLabel?: string;
  /** Sous « Supprimer x.pdf ? », quand la pièce vit aussi ailleurs (`formatRemovalNotice`). */
  removalNotice?: string;
}

/** Ce que reçoit `PiecesJustificativesField` : les pièces du champ, leur mise à jour, ses textes, son apparence, ce qu'il laisse à l'écran et son en-tête. */
export interface PiecesJustificativesFieldProps {
  pieces: readonly PieceJustificative[];
  onChange: (pieces: PieceJustificative[]) => void;
  labels?: PiecesJustificativesLabels;
  /** `card` : un document demandé (« Mes documents ») ; `plain` : dans une carte de saisie. */
  variant?: FileUploadVariant;
  options?: PiecesJustificativesOptions;
  /**
   * L'en-tête du dépôt : `PiecesJustificativesHeader`, ou ce que l'écran y met. Il porte le
   * `FileUploadTitle` qui nomme le groupe, au besoin réservé aux lecteurs d'écran.
   */
  children: ReactNode;
}

/** Les pièces justificatives d'un champ de volet : dépôt, liste, suppression confirmée, fichiers refusés. */
export function PiecesJustificativesField({
  pieces,
  onChange,
  labels = {},
  variant = "plain",
  options,
  children,
}: PiecesJustificativesFieldProps) {
  const removalTitleId = useId();
  const removalNoticeId = useId();
  const removalDescribedBy = joinIds([removalTitleId, labels.removalNotice && removalNoticeId]);
  const {
    rejections,
    announcement,
    triggerRef,
    pendingRemovalId,
    cancelRemovalRef,
    registerRemoveButton,
    addFichiers,
    askRemoval,
    cancelRemoval,
    confirmRemoval,
    dismissRejection,
  } = usePiecesJustificatives(pieces, onChange, options);

  return (
    <FileUpload variant={variant} accept={ACCEPT_PIECE_JUSTIFICATIVE} onFilesAdd={addFichiers}>
      {children}

      {pieces.length > 0 && (
        <FileUploadList aria-label="Fichiers déposés">
          {pieces.map((piece) =>
            piece.id === pendingRemovalId ? (
              <li key={piece.id}>
                <Alert variant="destructive-subdued">
                  <CircleAlertIcon aria-hidden="true" />
                  <AlertTitle id={removalTitleId} className="wrap-anywhere">
                    {formatRemovalQuestion(piece.fichier.name)}
                  </AlertTitle>
                  {labels.removalNotice && (
                    <AlertDescription id={removalNoticeId}>{labels.removalNotice}</AlertDescription>
                  )}
                  <AlertActions placement="end">
                    <Button
                      ref={cancelRemovalRef}
                      type="button"
                      variant="secondary"
                      size="sm"
                      aria-describedby={removalDescribedBy}
                      onClick={cancelRemoval}
                    >
                      Annuler
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      aria-describedby={removalDescribedBy}
                      onClick={confirmRemoval}
                    >
                      Supprimer
                    </Button>
                  </AlertActions>
                </Alert>
              </li>
            ) : (
              <PieceJustificativeItem
                key={piece.id}
                piece={piece}
                onRemove={askRemoval}
                removeRef={registerRemoveButton(piece.id)}
              />
            ),
          )}
        </FileUploadList>
      )}

      <PieceRejections rejections={rejections} onDismiss={dismissRejection} />

      <PiecesJustificativesTrigger
        ref={triggerRef}
        dropLabel={labels.dropLabel ?? DEFAULT_DROP_LABEL}
      />
      <StatusRegion message={announcement} />
    </FileUpload>
  );
}
