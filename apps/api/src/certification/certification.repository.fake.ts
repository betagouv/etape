import { normalizeForSearch } from "@etape/utils/text";

import type { CertificationRepository } from "./certification.repository.js";
import type {
  CertificationSearchFilter,
  CertificationSearchResult,
  ImportedCertificateur,
  ImportedCertification,
} from "./certification.types.js";

type StoredCertification = Omit<ImportedCertification, "numeroFiche" | "certificateurs">;

/**
 * Double de test : les répertoires en mémoire, écrits comme la base les écrit.
 * Exclu du build (`tsconfig.build.json`).
 */
export class FakeCertificationRepository implements CertificationRepository {
  readonly certifications = new Map<string, StoredCertification>();
  /** Par numéro de fiche, puis par SIRET et nom. */
  readonly certificateurs = new Map<string, Map<string, ImportedCertificateur>>();

  async searchCertifications(
    words: string[],
    { statut, isCertificateurInactif }: CertificationSearchFilter,
    limit: number,
  ): Promise<CertificationSearchResult> {
    const searchedWords = words.map(normalizeForSearch);
    const [firstWord = ""] = searchedWords;

    const found = [...this.certifications]
      .filter(([, stored]) => stored.statut === statut)
      .map(([numeroFiche, { repertoire, intitule, abrege, niveau }]) => {
        const certificateurs = this.listCertificateurs(numeroFiche)
          .filter(({ isInactif }) => isInactif === isCertificateurInactif)
          .map(({ siret, nom }) => ({ siret, nom }));
        const displayed = [abrege, intitule].filter(Boolean).join(" ");

        return {
          sortKey: normalizeForSearch(displayed),
          searchKey: normalizeForSearch(`${numeroFiche} ${displayed}`),
          certification: { numeroFiche, repertoire, intitule, abrege, niveau, certificateurs },
        };
      })
      .filter(({ certification }) => certification.certificateurs.length > 0)
      .filter(({ searchKey }) => searchedWords.every((word) => searchKey.includes(word)))
      .sort(
        (a, b) =>
          Number(b.sortKey.startsWith(firstWord)) - Number(a.sortKey.startsWith(firstWord)) ||
          a.sortKey.localeCompare(b.sortKey) ||
          a.certification.numeroFiche.localeCompare(b.certification.numeroFiche),
      );

    return {
      certificationCount: found.length,
      certifications: found.slice(0, limit).map(({ certification }) => certification),
    };
  }

  async hasCertification(): Promise<boolean> {
    return this.certifications.size > 0;
  }

  async countCertifications(): Promise<number> {
    return this.certifications.size;
  }

  async countCertificateurs(): Promise<number> {
    return [...this.certificateurs.values()].reduce((count, stored) => count + stored.size, 0);
  }

  async saveCertifications(certifications: ImportedCertification[]): Promise<void> {
    for (const { numeroFiche, repertoire, intitule, abrege, niveau, statut } of certifications) {
      this.certifications.set(numeroFiche, { repertoire, intitule, abrege, niveau, statut });
    }
  }

  async saveCertificateurs(certifications: ImportedCertification[]): Promise<void> {
    for (const { numeroFiche, certificateurs } of certifications) {
      if (!this.certifications.has(numeroFiche)) continue;

      const stored =
        this.certificateurs.get(numeroFiche) ?? new Map<string, ImportedCertificateur>();
      for (const certificateur of certificateurs) stored.set(toKey(certificateur), certificateur);
      this.certificateurs.set(numeroFiche, stored);
    }
  }

  async deleteCertificateursExcept(certifications: ImportedCertification[]): Promise<void> {
    for (const { numeroFiche, certificateurs } of certifications) {
      const kept = new Set(certificateurs.map(toKey));
      for (const key of this.certificateurs.get(numeroFiche)?.keys() ?? []) {
        if (!kept.has(key)) this.certificateurs.get(numeroFiche)?.delete(key);
      }
    }
  }

  transaction<T>(run: (repository: CertificationRepository) => Promise<T>): Promise<T> {
    return run(this);
  }

  /** Triés par nom, comme la base les agrège. */
  listCertificateurs(numeroFiche: string): ImportedCertificateur[] {
    return [...(this.certificateurs.get(numeroFiche)?.values() ?? [])].sort((a, b) =>
      a.nom.localeCompare(b.nom),
    );
  }
}

function toKey({ siret, nom }: ImportedCertificateur): string {
  return JSON.stringify([siret, nom]);
}
