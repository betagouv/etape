import { format, parse } from "date-fns";

/** Le format des dates saisies dans les volets, comme sur les maquettes. */
const FIELD_DATE_FORMAT = "dd/MM/yyyy";
/** Le même format, tel qu'on l'écrit au bénéficiaire. */
export const FIELD_DATE_FORMAT_LABEL = "JJ/MM/AAAA";
const REFERENCE_DATE = new Date(0);

/** L'aide des champs de date, comme sur les maquettes. */
export const DATE_DESCRIPTION = `Format : ${FIELD_DATE_FORMAT_LABEL}`;

/** Les bornes du calendrier, pour qu'il ne propose aucune date que le schéma refuserait. */
export interface DateFieldCalendar {
  defaultMonth: Date;
  startMonth?: Date;
  endMonth: Date;
  disabled: { before?: Date; after: Date };
}

/** La date saisie au format jj/mm/aaaa, `undefined` si elle est vide ou invalide. */
export function parseFieldDate(value: string): Date | undefined {
  if (!value) return undefined;
  const parsed = parse(value, FIELD_DATE_FORMAT, REFERENCE_DATE);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

/** La date au format jj/mm/aaaa des champs. */
export function formatFieldDate(date: Date): string {
  return format(date, FIELD_DATE_FORMAT);
}
