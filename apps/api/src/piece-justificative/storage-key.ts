const PIECES_JUSTIFICATIVES_PREFIX = "pieces-justificatives";

/**
 * La clé d'une pièce dans le bucket, construite côté serveur à partir du compte
 * de la session : on n'atteint ainsi que ses propres pièces. Le nom du fichier
 * n'y entre jamais. Quand le dossier sera en base, la clé deviendra
 * `dossiers/{dossierId}/pieces/{pieceId}` ; la table gardera celle des pièces
 * déjà déposées.
 */
export function buildPieceJustificativeKey(accountId: string, pieceId: string): string {
  return `${PIECES_JUSTIFICATIVES_PREFIX}/${accountId}/${pieceId}`;
}
