import { Injectable, Logger } from "@nestjs/common";

import { chunk } from "../common/chunk.js";
import { nestAdresse } from "../etablissement/adresse-etablissement.js";
import { EtablissementService } from "../etablissement/etablissement.service.js";
import { SIRENE_MAX_SIRETS_PER_REQUEST } from "../etablissement/sirene.js";
import { buildImportPlan } from "./import-plan.js";
import { ListePubliqueClient } from "./liste-publique.client.js";
import { OrganismeFormationRepository } from "./organisme-formation.repository.js";
import type {
  OrganismeFormationSearchResult,
  StoredOrganismeFormation,
} from "./organisme-formation.types.js";
import { toSearchWords } from "./search-words.js";
import { buildSireneCheck, selectOrganismesFormationToCheck } from "./sirene-check.js";

// Une liste deux fois plus courte que la base est un fichier tronqué, pas une vague de retraits.
const MIN_LISTE_PUBLIQUE_RATIO = 0.5;

const SEARCH_RESULT_LIMIT = 20;

const NO_ORGANISME_FORMATION: OrganismeFormationSearchResult = {
  organismeFormationCount: 0,
  organismesFormation: [],
};

// Dix appels à Sirene par nuit, en plus des organismes jamais vérifiés : chacun des 90 000 organismes
// sans adresse dans la liste est revu tous les 9 jours environ.
const SIRENE_RECHECK_LIMIT = 10_000;

/** Tient la copie locale des organismes de formation à la liste publique du jour, complétée par Sirene, et y cherche. */
@Injectable()
export class OrganismeFormationService {
  private readonly logger = new Logger(OrganismeFormationService.name);

  constructor(
    private readonly listePubliqueClient: ListePubliqueClient,
    private readonly etablissementService: EtablissementService,
    private readonly organismeFormationRepository: OrganismeFormationRepository,
  ) {}

  /**
   * Chaque mot de la saisie doit figurer dans l'organisme, dans n'importe quel ordre. Un organisme
   * retiré de la liste publique n'est plus proposé.
   */
  async searchOrganismesFormation(search: string): Promise<OrganismeFormationSearchResult> {
    const words = toSearchWords(search);
    if (words.length === 0) return NO_ORGANISME_FORMATION;

    const { organismeFormationCount, organismesFormation } =
      await this.organismeFormationRepository.searchOrganismesFormation(
        words,
        { isRetire: false },
        SEARCH_RESULT_LIMIT,
      );
    return {
      organismeFormationCount,
      organismesFormation: organismesFormation.map((found) => nestAdresse(found)),
    };
  }

  /** Premier remplissage : ne télécharge rien dès qu'un organisme est en base. */
  async syncOrganismesFormationIfEmpty(): Promise<void> {
    if (await this.organismeFormationRepository.hasOrganismeFormation()) return;

    await this.syncOrganismesFormation();
  }

  /**
   * Une adresse gardée que la forme commune ne sait pas porter (un code postal « 1320 ») est
   * écartée ici : l'import la réécrit vide et Sirene est interrogé à sa place.
   */
  private async findOrganismesFormation(): Promise<StoredOrganismeFormation[]> {
    const stored = await this.organismeFormationRepository.findOrganismesFormation();
    return stored.map((organismeFormation) => nestAdresse(organismeFormation));
  }

  /** La liste d'abord, écrite même si Sirene échoue ensuite : ce qu'il n'a pas rendu attend le passage suivant. */
  async syncOrganismesFormation(): Promise<void> {
    await this.importListePublique();
    await this.checkAdresses();
  }

  /**
   * Un organisme absent de la liste est marqué retiré, jamais supprimé ; les changements de numéro,
   * de SIRET et d'adresse sont notés au journal.
   */
  private async importListePublique(): Promise<void> {
    const { organismesFormation, invalidRowCount } =
      await this.listePubliqueClient.fetchListePublique();
    const stored = await this.findOrganismesFormation();

    const listedCount = stored.filter(({ isRetire }) => !isRetire).length;
    if (
      organismesFormation.length === 0 ||
      organismesFormation.length < listedCount * MIN_LISTE_PUBLIQUE_RATIO
    ) {
      throw new Error(
        `Liste publique des organismes de formation incomplète : ${organismesFormation.length} organismes lus, ${invalidRowCount} lignes illisibles, ${listedCount} en base`,
      );
    }

    const plan = buildImportPlan(stored, organismesFormation);
    await this.organismeFormationRepository.transaction(async (repository) => {
      // Avant l'écriture, qui retrouve chaque organisme par son numéro.
      for (const { id, numeroDeclarationActivite } of plan.renumbered) {
        await repository.renumberOrganismeFormation(id, numeroDeclarationActivite);
      }
      await repository.saveOrganismesFormation(plan.organismesFormation);
      await repository.markOrganismesFormationRetire(plan.retireIds);
      await repository.saveChangements(plan.changements);
    });

    this.logger.log(
      // Des compteurs seulement : la dénomination d'un organisme est souvent le nom d'une personne.
      `Organismes de formation importés : ${organismesFormation.length} dans la liste, ${invalidRowCount} lignes illisibles, ${plan.renumbered.length} renumérotés, ${plan.retireIds.length} retirés, ${plan.changements.length} changements.`,
    );
  }

  /**
   * Demande à Sirene l'adresse des organismes dont la liste n'en donne pas, par paquets écrits un à
   * un : une erreur en cours de route garde les paquets déjà écrits. Un établissement illisible
   * n'en est pas une : il est compté, et son organisme garde son adresse.
   */
  private async checkAdresses(): Promise<void> {
    const toCheck = selectOrganismesFormationToCheck(
      await this.findOrganismesFormation(),
      SIRENE_RECHECK_LIMIT,
    );

    let unknownSiretCount = 0;
    let invalidSiretCount = 0;
    let changementCount = 0;
    for (const batch of chunk(toCheck, SIRENE_MAX_SIRETS_PER_REQUEST)) {
      // Quelques organismes partagent un SIRET.
      const sirets = [...new Set(batch.map(({ siret }) => siret))];
      const found = await this.etablissementService.findAdressesBySiret(sirets);
      const check = buildSireneCheck(batch, found, new Date());

      await this.organismeFormationRepository.transaction(async (repository) => {
        await repository.saveCheckedOrganismesFormation(check.checked);
        await repository.saveChangements(check.changements);
      });
      unknownSiretCount += check.unknownSiretCount;
      invalidSiretCount += check.invalidSiretCount;
      changementCount += check.changements.length;
    }

    this.logger.log(
      `Adresses des organismes de formation vérifiées dans Sirene : ${toCheck.length} organismes, ${unknownSiretCount} au SIRET inconnu, ${invalidSiretCount} à l'établissement illisible, ${changementCount} changements.`,
    );
  }
}
