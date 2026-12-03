import { Injectable, Logger } from "@nestjs/common";

import { CertificationRepository } from "./certification.repository.js";
import { STATUT_CERTIFICATION, type CertificationSearchResult } from "./certification.types.js";
import { FranceCompetencesClient } from "./france-competences.client.js";

const SEARCH_RESULT_LIMIT = 20;

// Un export deux fois plus court que la base est un fichier tronqué, pas une vague de retraits.
const MIN_EXPORT_RATIO = 0.5;

const NO_CERTIFICATION: CertificationSearchResult = {
  certificationCount: 0,
  certifications: [],
};

/** Tient la copie locale des répertoires RNCP et RS au dernier export de France compétences, et y cherche. */
@Injectable()
export class CertificationService {
  private readonly logger = new Logger(CertificationService.name);

  constructor(
    private readonly franceCompetencesClient: FranceCompetencesClient,
    private readonly certificationRepository: CertificationRepository,
  ) {}

  /**
   * Chaque mot de la saisie doit figurer dans la fiche, dans n'importe quel ordre. Seule une fiche
   * active se délivre encore, et seul un certificateur actif la délivre : ni les fiches inactives, ni
   * les certificateurs inactifs, ni les fiches sans certificateur actif ne sont proposés.
   */
  async searchCertifications(search: string): Promise<CertificationSearchResult> {
    const words = search.split(/\s+/).filter(Boolean);
    if (words.length === 0) return NO_CERTIFICATION;

    return this.certificationRepository.searchCertifications(
      words,
      { statut: STATUT_CERTIFICATION.ACTIVE, isCertificateurInactif: false },
      SEARCH_RESULT_LIMIT,
    );
  }

  /** Premier remplissage : ne télécharge rien dès qu'une fiche est en base. */
  async syncCertificationsIfEmpty(): Promise<void> {
    if (await this.certificationRepository.hasCertification()) return;

    await this.syncCertifications();
  }

  /** Une fiche absente de l'export garde son dernier état : l'export contient déjà les inactives. */
  async syncCertifications(): Promise<void> {
    const { fileNames, certifications } = await this.franceCompetencesClient.fetchCertifications();
    const certificateurCount = certifications.reduce(
      (count, { certificateurs }) => count + certificateurs.length,
      0,
    );
    const storedCertificationCount = await this.certificationRepository.countCertifications();
    const storedCertificateurCount = await this.certificationRepository.countCertificateurs();
    if (
      certifications.length === 0 ||
      certifications.length < storedCertificationCount * MIN_EXPORT_RATIO ||
      certificateurCount < storedCertificateurCount * MIN_EXPORT_RATIO
    ) {
      throw new Error(
        `Export de certifications incomplet : ${certifications.length} fiches et ${certificateurCount} certificateurs lus, ${storedCertificationCount} et ${storedCertificateurCount} en base`,
      );
    }

    await this.certificationRepository.transaction(async (repository) => {
      await repository.saveCertifications(certifications);
      await repository.saveCertificateurs(certifications);
      await repository.deleteCertificateursExcept(certifications);
    });

    const activeCount = certifications.filter(
      ({ statut }) => statut === STATUT_CERTIFICATION.ACTIVE,
    ).length;
    this.logger.log(
      // Le nom d'un fichier date l'export : un export ancien se verrait dans le journal.
      `Certifications importées de ${fileNames.join(" et ")} : ${certifications.length} fiches, dont ${activeCount} actives.`,
    );
  }
}
