/** Un fichier reçu, tel que le pipe le transmet au service. */
export interface Fichier {
  filename: string;
  content: Buffer;
}

/** Une pièce justificative déposée, telle que le service la rend. */
export interface PieceJustificative {
  id: string;
  filename: string;
  mimeType: string;
  size: number;
  sha256: string;
  dateDepot: Date;
}
