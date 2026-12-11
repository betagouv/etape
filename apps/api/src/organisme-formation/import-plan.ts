import { findChangement } from "./changement.js";
import { formatAdresse } from "./format-adresse.js";
import {
  ORIGINE_ADRESSE,
  TYPE_CHANGEMENT,
  type AdresseTracking,
  type ChangementOrganismeFormation,
  type ImportedOrganismeFormation,
  type ImportPlan,
  type SavedOrganismeFormation,
  type StoredOrganismeFormation,
} from "./organisme-formation.types.js";

const UNKNOWN_ADRESSE_TRACKING: AdresseTracking = {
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
    // Dans la liste du jour : l'organisme n'est pas retiré, ou ne l'est plus.
    const saved = { ...trackAdresse(listed, known), isRetire: false };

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
    retireIds: stored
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
  const ambiguousNumeros = new Set<string>();
  for (const listed of imported) {
    if (storedByNumero.has(listed.numeroDeclarationActivite)) continue;

    const gone = listed.previousNumerosDeclarationActivite
      .filter((numero) => !importedNumeros.has(numero))
      .flatMap((numero) => storedByNumero.get(numero) ?? []);
    for (const known of gone) {
      const candidate = candidates.get(known.id) ?? { known, numeros: [] };
      candidate.numeros.push(listed.numeroDeclarationActivite);
      candidates.set(known.id, candidate);
    }
    if (gone.length > 1) ambiguousNumeros.add(listed.numeroDeclarationActivite);
  }

  const renumbered = new Map<string, StoredOrganismeFormation>();
  for (const { known, numeros } of candidates.values()) {
    const [numero] = numeros;
    if (numero !== undefined && numeros.length === 1 && !ambiguousNumeros.has(numero)) {
      renumbered.set(numero, known);
    }
  }
  return renumbered;
}

function trackAdresse(
  listed: ImportedOrganismeFormation,
  known: StoredOrganismeFormation | undefined,
): ImportedOrganismeFormation & AdresseTracking {
  if (formatAdresse(listed) !== null) {
    return {
      ...listed,
      ...UNKNOWN_ADRESSE_TRACKING,
      origineAdresse: ORIGINE_ADRESSE.LISTE_PUBLIQUE,
    };
  }
  if (!known) return { ...listed, ...UNKNOWN_ADRESSE_TRACKING };

  // La liste ne donne pas d'adresse : celle de la base reste affichée jusqu'à la réponse de Sirene,
  // redemandée sans attendre si le SIRET a changé ou si l'adresse venait de la liste.
  const wasFromListe = known.origineAdresse === ORIGINE_ADRESSE.LISTE_PUBLIQUE;
  const isUpToDate = !wasFromListe && known.siret === listed.siret;

  return {
    ...listed,
    adresse: known.adresse,
    codePostal: known.codePostal,
    commune: known.commune,
    origineAdresse: wasFromListe ? null : known.origineAdresse,
    statutDiffusion: known.statutDiffusion,
    sireneCheckedAt: isUpToDate ? known.sireneCheckedAt : null,
  };
}

function findChangements(
  known: StoredOrganismeFormation,
  saved: SavedOrganismeFormation,
): ChangementOrganismeFormation[] {
  return [
    findChangement(
      known.id,
      TYPE_CHANGEMENT.NUMERO_DECLARATION_ACTIVITE,
      known.numeroDeclarationActivite,
      saved.numeroDeclarationActivite,
    ),
    findChangement(known.id, TYPE_CHANGEMENT.SIRET, known.siret, saved.siret),
    findChangement(known.id, TYPE_CHANGEMENT.ADRESSE, formatAdresse(known), formatAdresse(saved)),
  ].filter((changement) => changement !== null);
}
