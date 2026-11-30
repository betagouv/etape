import { formatAdresse } from "./format-adresse.js";
import {
  ORIGINE_ADRESSE,
  TYPE_CHANGEMENT,
  type ChangementOrganismeFormation,
  type ImportedOrganismeFormation,
  type ImportPlan,
  type SavedOrganismeFormation,
  type StoredOrganismeFormation,
  type SuiviAdresse,
} from "./organisme-formation.types.js";

const UNKNOWN_SUIVI_ADRESSE: SuiviAdresse = {
  origineAdresse: null,
  statutDiffusion: null,
  sireneCheckedAt: null,
};

/**
 * Compare la liste du jour à ce que la base connaît. Tout organisme de la liste est écrit ; un
 * organisme connu qui n'y figure plus est retiré, sauf s'il y revient sous un nouveau numéro.
 */
export function buildImportPlan(
  stored: StoredOrganismeFormation[],
  imported: ImportedOrganismeFormation[],
): ImportPlan {
  const storedByNumero = new Map(stored.map((known) => [known.numeroDeclarationActivite, known]));
  const importedNumeros = new Set(imported.map((listed) => listed.numeroDeclarationActivite));
  const renumberedByNumero = findRenumbered(storedByNumero, importedNumeros, imported);

  const organismesFormation: SavedOrganismeFormation[] = [];
  const changements: ChangementOrganismeFormation[] = [];
  for (const listed of imported) {
    const numero = listed.numeroDeclarationActivite;
    const known = storedByNumero.get(numero) ?? renumberedByNumero.get(numero);
    const saved = toSavedOrganismeFormation(listed, known);

    organismesFormation.push(saved);
    if (known) changements.push(...findChangements(known, saved));
  }

  const renumberedIds = new Set([...renumberedByNumero.values()].map(({ id }) => id));

  return {
    renumbered: [...renumberedByNumero].map(([numeroDeclarationActivite, { id }]) => ({
      id,
      numeroDeclarationActivite,
    })),
    organismesFormation,
    retiredIds: stored
      .filter(
        (known) =>
          !known.isRetire &&
          !importedNumeros.has(known.numeroDeclarationActivite) &&
          !renumberedIds.has(known.id),
      )
      .map(({ id }) => id),
    changements,
  };
}

/**
 * Par nouveau numéro, l'organisme connu qui le porte désormais : son ancien numéro a quitté la
 * liste et un seul nouvel organisme le cite parmi ses numéros précédents. Dans le doute (deux
 * anciens numéros cités, ou un ancien numéro cité deux fois), le nouvel organisme est créé et
 * l'ancien retiré.
 */
function findRenumbered(
  storedByNumero: Map<string, StoredOrganismeFormation>,
  importedNumeros: Set<string>,
  imported: ImportedOrganismeFormation[],
): Map<string, StoredOrganismeFormation> {
  const candidates = new Map<string, { known: StoredOrganismeFormation; numeros: string[] }>();
  for (const listed of imported) {
    if (storedByNumero.has(listed.numeroDeclarationActivite)) continue;

    const gone = listed.previousNumerosDeclarationActivite
      .filter((numero) => !importedNumeros.has(numero))
      .flatMap((numero) => storedByNumero.get(numero) ?? []);
    const [known] = gone;
    if (!known || gone.length > 1) continue;

    const candidate = candidates.get(known.id) ?? { known, numeros: [] };
    candidate.numeros.push(listed.numeroDeclarationActivite);
    candidates.set(known.id, candidate);
  }

  const renumbered = new Map<string, StoredOrganismeFormation>();
  for (const { known, numeros } of candidates.values()) {
    const [numero] = numeros;
    if (numero !== undefined && numeros.length === 1) renumbered.set(numero, known);
  }
  return renumbered;
}

function toSavedOrganismeFormation(
  listed: ImportedOrganismeFormation,
  known: StoredOrganismeFormation | undefined,
): SavedOrganismeFormation {
  if (formatAdresse(listed) !== null) {
    return { ...listed, ...UNKNOWN_SUIVI_ADRESSE, origineAdresse: ORIGINE_ADRESSE.LISTE_PUBLIQUE };
  }
  if (!known) return { ...listed, ...UNKNOWN_SUIVI_ADRESSE };

  // La liste ne donne pas d'adresse : celle de la base reste affichée jusqu'à la réponse de Sirene,
  // redemandée si elle ne vaut plus pour ce SIRET ou si elle venait de la liste.
  const isFromSirene = known.origineAdresse === ORIGINE_ADRESSE.SIRENE;
  const isUpToDate = isFromSirene && known.siret === listed.siret;

  return {
    ...listed,
    adresse: known.adresse,
    codePostal: known.codePostal,
    commune: known.commune,
    origineAdresse: isFromSirene ? ORIGINE_ADRESSE.SIRENE : null,
    statutDiffusion: known.statutDiffusion,
    sireneCheckedAt: isUpToDate ? known.sireneCheckedAt : null,
  };
}

function findChangements(
  known: StoredOrganismeFormation,
  saved: SavedOrganismeFormation,
): ChangementOrganismeFormation[] {
  const values: [ChangementOrganismeFormation["typeChangement"], string | null, string | null][] = [
    [
      TYPE_CHANGEMENT.NUMERO_DECLARATION_ACTIVITE,
      known.numeroDeclarationActivite,
      saved.numeroDeclarationActivite,
    ],
    [TYPE_CHANGEMENT.SIRET, known.siret, saved.siret],
    [TYPE_CHANGEMENT.ADRESSE, formatAdresse(known), formatAdresse(saved)],
  ];

  return values.flatMap(([typeChangement, previousValue, newValue]) =>
    previousValue === null || previousValue === newValue
      ? []
      : { organismeFormationId: known.id, typeChangement, previousValue, newValue },
  );
}
