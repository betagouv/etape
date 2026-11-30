import { BadRequestException, StandardSchemaValidationPipe } from "@nestjs/common";

/** Un champ refusé et la raison du refus, sans la valeur reçue. */
export interface InvalidField {
  champ: string;
  message: string;
}

/** La 400 d'une entrée invalide, que la validation passe par un schéma ou non. */
export function createInvalidInputException(erreurs: InvalidField[]): BadRequestException {
  return new BadRequestException({ code: "ENTREE_INVALIDE", erreurs });
}

/**
 * Valide toute entrée déclarée avec `{ schema }` par le schéma du contrat
 * (`architecture-api.md`, décision 4). Le corps d'erreur nomme les champs et
 * leurs messages, jamais la valeur reçue, qui peut être une donnée personnelle.
 */
export function createValidationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) =>
      createInvalidInputException(
        issues.map(({ path = [], message }) => ({
          champ: path
            .map((segment) => String(typeof segment === "object" ? segment.key : segment))
            .join("."),
          message,
        })),
      ),
  });
}
