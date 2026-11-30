import { Injectable, Logger } from "@nestjs/common";

import { buildImportPlan } from "./import-plan.js";
import { ListePubliqueClient } from "./liste-publique.client.js";
import { OrganismeFormationRepository } from "./organisme-formation.repository.js";

// Une liste deux fois plus courte que la base est un fichier tronqué, pas une vague de retraits.
const MIN_LISTE_PUBLIQUE_RATIO = 0.5;

/** Tient la copie locale des organismes de formation à la liste publique du jour. */
@Injectable()
export class OrganismeFormationService {
  private readonly logger = new Logger(OrganismeFormationService.name);

  constructor(
    private readonly listePubliqueClient: ListePubliqueClient,
    private readonly organismeFormationRepository: OrganismeFormationRepository,
  ) {}

  /** Premier remplissage : ne télécharge rien dès qu'un organisme est en base. */
  async syncOrganismesFormationIfEmpty(): Promise<void> {
    if (await this.organismeFormationRepository.hasOrganismeFormation()) return;

    await this.syncOrganismesFormation();
  }

  /**
   * Un organisme absent de la liste est marqué retiré, jamais supprimé ; les changements de numéro,
   * de SIRET et d'adresse sont notés au journal.
   */
  async syncOrganismesFormation(): Promise<void> {
    const { organismesFormation, invalidRowCount } =
      await this.listePubliqueClient.fetchListePublique();
    const stored = await this.organismeFormationRepository.findOrganismesFormation();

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
      await repository.markOrganismesFormationRetired(plan.retiredIds);
      await repository.saveChangements(plan.changements);
    });

    this.logger.log(
      // Des compteurs seulement : la dénomination d'un organisme est souvent le nom d'une personne.
      `Organismes de formation importés : ${organismesFormation.length} dans la liste, ${invalidRowCount} lignes illisibles, ${plan.renumbered.length} renumérotés, ${plan.retiredIds.length} retirés, ${plan.changements.length} changements.`,
    );
  }
}
