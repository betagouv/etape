import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { parse } from "csv-parse";

import type { Env } from "../config/env.js";
import { LISTE_PUBLIQUE_CSV_OPTIONS, readListePublique } from "./liste-publique.js";
import type { ListePublique } from "./organisme-formation.types.js";

// Le fichier pèse 37 Mo et arrive en 12 s environ.
const REQUEST_TIMEOUT_MS = 120_000;

/** Liste publique des organismes de formation, que le ministère du Travail régénère chaque jour, sans clé. */
@Injectable()
export class ListePubliqueClient {
  constructor(private readonly config: ConfigService<Env, true>) {}

  async fetchListePublique(): Promise<ListePublique> {
    const response = await fetch(
      this.config.get("LISTE_ORGANISMES_FORMATION_URL", { infer: true }),
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) },
    );
    if (!response.ok) {
      throw new Error(`La liste publique des organismes de formation a répondu ${response.status}`);
    }
    if (!response.body) {
      throw new Error("La liste publique des organismes de formation est arrivée sans contenu");
    }

    // Par numéro de ligne : une ligne mal formée peut être écartée en deux morceaux.
    const malformedLines = new Set<number>();
    const parser = parse({
      ...LISTE_PUBLIQUE_CSV_OPTIONS,
      on_skip: (error) => {
        if (typeof error?.lines === "number") malformedLines.add(error.lines);
      },
    });

    // Lue au fil de l'eau : le fichier entier et ses 31 colonnes ne tiennent jamais en mémoire.
    const { organismesFormation, invalidRowCount } = await pipeline(
      Readable.fromWeb(response.body),
      parser,
      readListePublique,
    );

    return { organismesFormation, invalidRowCount: invalidRowCount + malformedLines.size };
  }
}
