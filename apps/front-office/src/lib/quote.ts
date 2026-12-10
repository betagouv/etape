/** Un texte entre guillemets français, avec les espaces insécables qui les tiennent : « Mes documents ». */
export function quote(text: string): string {
  return `«\u00a0${text}\u00a0»`;
}
