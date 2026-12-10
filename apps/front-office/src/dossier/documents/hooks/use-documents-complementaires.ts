import { useRef, useState, type KeyboardEvent, type RefCallback, type RefObject } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";

import { useAnnouncement } from "@etape/ui/hooks/use-announcement";
import { KEY } from "@etape/ui/lib/keys";

import { removeById, replaceById } from "@/lib/list-by-id";

import {
  checkFichiers,
  createPieces,
  formatAddAnnouncement,
  type PieceJustificative,
} from "../../domain/piece-justificative";
import { useButtonRegistry } from "../../hooks/use-button-registry";
import { useFocusAfterRender } from "../../hooks/use-focus-after-render";
import {
  createDisplayedRejections,
  type DisplayedRejection,
} from "../../hooks/use-pieces-justificatives";
import { useRemovalDialog, type UseRemovalDialogResult } from "../../hooks/use-removal-dialog";
import {
  CANCEL_ANNOUNCEMENT,
  createCurrentDocumentComplementaire,
  createDocumentComplementaire,
  createEmptyCurrentDocumentComplementaire,
  EDIT_BLOCKED_MESSAGE,
  formatEditAnnouncement,
  formatEditCancelAnnouncement,
  formatRemovalAnnouncement,
  formatSaveAnnouncement,
  isDocumentComplementaireFilled,
  NEW_DOCUMENT_TITLE,
  REMOVAL_KIND,
  type CurrentDocumentComplementaire,
  type DocumentComplementaire,
  type RemovalKind,
} from "../domain/document-complementaire";
import { DOCUMENTS_FIELD, type DocumentsFormData } from "../schema";

/** La suppression qui attend sa confirmation, et ce que la fenêtre en montre. */
export interface DocumentComplementaireRemoval {
  kind: RemovalKind;
  /** Le document montré dans la fenêtre : celui qu'on supprime, ou la saisie dont on retire le dernier fichier. */
  document: CurrentDocumentComplementaire;
  /** Le document enregistré qui part ; `null` pour la saisie d'un nouveau document. */
  documentId: string | null;
  /** Vrai quand la suppression part du bloc de saisie : confirmée, elle le referme. */
  isCurrent: boolean;
  /** Le bouton qui a ouvert la fenêtre : il reprend le focus quand on annule. */
  opener: HTMLElement | null;
}

/** La carte de dépôt, affichée quand aucun bloc de saisie n'est ouvert : un dépôt en ouvre un. */
export interface DropZoneState {
  isVisible: boolean;
  /** Les fichiers d'un dépôt entièrement refusé ; ceux d'un dépôt en partie accepté passent au bloc. */
  rejections: readonly DisplayedRejection[];
  /** « Ajouter un fichier » : il reprend le focus quand la carte revient, ou qu'un message disparaît. */
  triggerRef: RefObject<HTMLButtonElement | null>;
  addFichiers: (fichiers: File[]) => void;
  dismissRejection: (id: string) => void;
}

/** Le bloc de saisie : son état et ses actions. */
export interface CurrentDocumentComplementaireState {
  isOpen: boolean;
  /** Le document enregistré que la saisie modifie ; `null` pour un nouveau document. */
  documentId: string | null;
  /** « Nouveau document », ou le nom enregistré du document qu'on renomme. */
  title: string;
  /** Faux tant que le nom manque : « Enregistrer le document » est grisé. */
  isFilled: boolean;
  /** Les fichiers refusés du dépôt qui a ouvert le bloc. */
  initialRejections: readonly DisplayedRejection[];
  validate: () => Promise<void>;
  /** Entrée dans le nom enregistre le document, au lieu d'envoyer tout le volet. */
  saveOnEnter: (event: KeyboardEvent<HTMLInputElement>) => void;
  cancel: () => void;
  /** Le dernier fichier du bloc : la fenêtre demande confirmation, le document part avec lui. */
  removeLastPiece: () => void;
}

/** Les documents enregistrés, et ce qu'on peut faire de chacun. */
export interface DocumentComplementaireListState {
  documents: readonly DocumentComplementaire[];
  /** Le document qu'on a voulu renommer pendant une autre saisie : sa carte dit pourquoi rien ne se passe. */
  blockedDocumentId: string | null;
  /** « Renommer » : il reprend le focus quand la saisie se referme. */
  registerEditButton: (documentId: string) => RefCallback<HTMLButtonElement>;
  /** La corbeille du document : elle reprend le focus quand on renonce à le supprimer. */
  registerRemoveButton: (documentId: string) => RefCallback<HTMLButtonElement>;
  edit: (document: DocumentComplementaire) => void;
  /** Les fichiers d'un document enregistré, ajoutés ou retirés depuis sa carte. */
  changePieces: (documentId: string, pieces: PieceJustificative[]) => void;
  requestRemoval: (document: DocumentComplementaire) => void;
  /** Le dernier fichier d'un document enregistré : la fenêtre demande confirmation, le document part avec lui. */
  requestLastPieceRemoval: (document: DocumentComplementaire) => void;
}

/** Ce que renvoie `useDocumentsComplementaires` : l'annonce, la carte de dépôt, le bloc de saisie, les documents enregistrés et la fenêtre de suppression. */
export interface UseDocumentsComplementairesResult {
  /** Pour la région `role="status"` de la section. */
  announcement: string;
  dropZone: DropZoneState;
  currentDocument: CurrentDocumentComplementaireState;
  list: DocumentComplementaireListState;
  removalDialog: Omit<
    UseRemovalDialogResult<DocumentComplementaireRemoval>,
    "requestRemoval" | "closeRemoval"
  > & {
    cancelRemoval: () => void;
    confirmRemoval: () => void;
  };
}

/** Le bouton qui a le focus au moment où la fenêtre s'ouvre. */
function findFocusedElement(): HTMLElement | null {
  const element = document.activeElement;
  return element instanceof HTMLElement && element !== document.body ? element : null;
}

/**
 * Les documents complémentaires de « Mes documents » (maquette, écrans 01 et 10 à 15). Un dépôt
 * dans la carte de dépôt ouvre le bloc de saisie, avec ses fichiers ; « Enregistrer le document »
 * l'ajoute à la liste et referme le bloc, « Renommer » le rouvre sur un document enregistré.
 * Un document part par sa corbeille, ou avec son dernier fichier, chaque fois après confirmation.
 * Une seule saisie à la fois ; tout vit dans le formulaire du volet.
 */
export function useDocumentsComplementaires(
  form: UseFormReturn<DocumentsFormData>,
): UseDocumentsComplementairesResult {
  const { control } = form;
  const documents = useWatch({ control, name: DOCUMENTS_FIELD.DOCUMENTS_COMPLEMENTAIRES });
  const isOpen = useWatch({ control, name: DOCUMENTS_FIELD.HAS_CURRENT_DOCUMENT_COMPLEMENTAIRE });
  const currentDocumentId = useWatch({
    control,
    name: DOCUMENTS_FIELD.CURRENT_DOCUMENT_COMPLEMENTAIRE_ID,
  });
  const isFilled = useWatch({
    control,
    compute: (values: DocumentsFormData) =>
      isDocumentComplementaireFilled(values.currentDocumentComplementaire),
  });
  const { message: announcement, announce } = useAnnouncement();
  const [blockedDocumentId, setBlockedDocumentId] = useState<string | null>(null);
  const [dropZoneRejections, setDropZoneRejections] = useState<readonly DisplayedRejection[]>([]);
  const [initialRejections, setInitialRejections] = useState<readonly DisplayedRejection[]>([]);
  const dropZoneTriggerRef = useRef<HTMLButtonElement>(null);
  const editButtons = useButtonRegistry();
  const removeButtons = useButtonRegistry();
  const focusAfterRender = useFocusAfterRender();
  const dialog = useRemovalDialog<DocumentComplementaireRemoval>();

  const focusDropZone = (): void => dropZoneTriggerRef.current?.focus();
  const focusNomField = (): void => form.setFocus(DOCUMENTS_FIELD.NOM_DOCUMENT);
  const focusEditButton = (documentId: string) => (): void => {
    editButtons.focus(documentId);
  };

  const setCurrentDocument = (
    current: CurrentDocumentComplementaire,
    documentId: string | null,
  ): void => {
    form.setValue(DOCUMENTS_FIELD.CURRENT_DOCUMENT_COMPLEMENTAIRE, current);
    form.setValue(DOCUMENTS_FIELD.CURRENT_DOCUMENT_COMPLEMENTAIRE_ID, documentId);
  };

  const setDocuments = (next: DocumentComplementaire[]): void =>
    form.setValue(DOCUMENTS_FIELD.DOCUMENTS_COMPLEMENTAIRES, next);

  /** Referme le bloc sur une saisie vide, sans erreur ; `focus` se place une fois le bloc parti. */
  const closeCurrentDocument = (focus?: () => void): void => {
    if (focus) focusAfterRender(focus);
    form.setValue(DOCUMENTS_FIELD.HAS_CURRENT_DOCUMENT_COMPLEMENTAIRE, false);
    setCurrentDocument(createEmptyCurrentDocumentComplementaire(), null);
    form.clearErrors(DOCUMENTS_FIELD.NOM_DOCUMENT);
    setBlockedDocumentId(null);
    setInitialRejections([]);
  };

  /** Ouvre le bloc sur cette saisie, le focus sur le nom. */
  const openCurrentDocument = (
    current: CurrentDocumentComplementaire,
    documentId: string | null,
  ): void => {
    focusAfterRender(focusNomField);
    setCurrentDocument(current, documentId);
    form.setValue(DOCUMENTS_FIELD.HAS_CURRENT_DOCUMENT_COMPLEMENTAIRE, true);
  };

  const addFichiers = (fichiers: File[]): void => {
    if (isOpen || fichiers.length === 0) return;
    const checked = checkFichiers(fichiers);
    const rejections = createDisplayedRejections(checked.rejected);
    announce(formatAddAnnouncement(checked));
    if (checked.accepted.length === 0) {
      setDropZoneRejections(rejections);
      return;
    }
    setDropZoneRejections([]);
    setInitialRejections(rejections);
    openCurrentDocument(
      { nomDocument: "", piecesJustificatives: createPieces(checked.accepted, new Date()) },
      null,
    );
  };

  const dismissDropZoneRejection = (id: string): void => {
    setDropZoneRejections((current) => removeById(current, id));
    focusDropZone();
  };

  const validate = async (): Promise<void> => {
    const isValid = await form.trigger(DOCUMENTS_FIELD.NOM_DOCUMENT);
    if (!isValid) {
      focusNomField();
      return;
    }
    const values = form.getValues();
    const { currentDocumentComplementaire, currentDocumentComplementaireId } = values;
    if (!isDocumentComplementaireFilled(currentDocumentComplementaire)) return;
    const saved = createDocumentComplementaire(
      currentDocumentComplementaireId ?? crypto.randomUUID(),
      currentDocumentComplementaire,
    );

    if (currentDocumentComplementaireId === null) {
      setDocuments([...values.documentsComplementaires, saved]);
      announce(formatSaveAnnouncement(saved.nomDocument));
    } else {
      setDocuments(replaceById(values.documentsComplementaires, saved));
      announce(formatEditAnnouncement(saved.nomDocument));
    }
    closeCurrentDocument(focusEditButton(saved.id));
  };

  const saveOnEnter = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key !== KEY.ENTER || event.nativeEvent.isComposing) return;
    event.preventDefault();
    void validate();
  };

  const editedDocument = documents.find(({ id }) => id === currentDocumentId);

  const cancel = (): void => {
    if (editedDocument) {
      closeCurrentDocument(focusEditButton(editedDocument.id));
      announce(formatEditCancelAnnouncement(editedDocument.nomDocument));
    } else {
      closeCurrentDocument(focusDropZone);
      announce(CANCEL_ANNOUNCEMENT);
    }
  };

  const edit = (document: DocumentComplementaire): void => {
    if (isOpen) {
      setBlockedDocumentId(document.id);
      announce(EDIT_BLOCKED_MESSAGE);
      return;
    }
    openCurrentDocument(createCurrentDocumentComplementaire(document), document.id);
    announce("");
  };

  const changePieces = (documentId: string, pieces: PieceJustificative[]): void => {
    const current = form.getValues(DOCUMENTS_FIELD.DOCUMENTS_COMPLEMENTAIRES);
    const document = current.find(({ id }) => id === documentId);
    if (!document) return;
    setDocuments(replaceById(current, { ...document, piecesJustificatives: pieces }));
  };

  const requestRemoval = (document: DocumentComplementaire): void =>
    dialog.requestRemoval({
      kind: REMOVAL_KIND.DOCUMENT,
      document,
      documentId: document.id,
      isCurrent: false,
      opener: findFocusedElement(),
    });

  const requestLastPieceRemoval = (document: DocumentComplementaire): void =>
    dialog.requestRemoval({
      kind: REMOVAL_KIND.LAST_PIECE,
      document,
      documentId: document.id,
      isCurrent: false,
      opener: findFocusedElement(),
    });

  const removeLastPiece = (): void => {
    const values = form.getValues();
    const { currentDocumentComplementaire } = values;
    dialog.requestRemoval({
      kind: REMOVAL_KIND.LAST_PIECE,
      document: editedDocument
        ? { ...currentDocumentComplementaire, nomDocument: editedDocument.nomDocument }
        : currentDocumentComplementaire,
      documentId: values.currentDocumentComplementaireId,
      isCurrent: true,
      opener: findFocusedElement(),
    });
  };

  const cancelRemoval = (): void => {
    const { removal } = dialog;
    if (removal === null) return;
    dialog.closeRemoval(() => {
      if (removal.opener?.isConnected) removal.opener.focus();
      else if (removal.documentId !== null) removeButtons.focus(removal.documentId);
    });
  };

  const confirmRemoval = (): void => {
    const { removal } = dialog;
    if (removal === null) return;
    const current = form.getValues(DOCUMENTS_FIELD.DOCUMENTS_COMPLEMENTAIRES);
    const index = current.findIndex(({ id }) => id === removal.documentId);
    const remaining =
      removal.documentId === null ? current : removeById(current, removal.documentId);
    setDocuments(remaining);
    if (removal.isCurrent) closeCurrentDocument();
    announce(formatRemovalAnnouncement(removal.document.nomDocument));

    const next = index < 0 ? undefined : (remaining[index] ?? remaining[index - 1]);
    dialog.closeRemoval(() => {
      if (next !== undefined && editButtons.focus(next.id)) return;
      if (dropZoneTriggerRef.current) focusDropZone();
      else focusNomField();
    });
  };

  return {
    announcement,
    dropZone: {
      isVisible: !isOpen,
      rejections: dropZoneRejections,
      triggerRef: dropZoneTriggerRef,
      addFichiers,
      dismissRejection: dismissDropZoneRejection,
    },
    currentDocument: {
      isOpen,
      documentId: currentDocumentId,
      title: editedDocument?.nomDocument ?? NEW_DOCUMENT_TITLE,
      isFilled,
      initialRejections,
      validate,
      saveOnEnter,
      cancel,
      removeLastPiece,
    },
    list: {
      documents,
      blockedDocumentId,
      registerEditButton: editButtons.register,
      registerRemoveButton: removeButtons.register,
      edit,
      changePieces,
      requestRemoval,
      requestLastPieceRemoval,
    },
    removalDialog: {
      removal: dialog.removal,
      isRemovalOpen: dialog.isRemovalOpen,
      cancelRemoval,
      confirmRemoval,
      restoreFocusAfterRemoval: dialog.restoreFocusAfterRemoval,
    },
  };
}
