import { Controller } from "react-hook-form";

import { useDossierVolets } from "../../hooks/use-dossier-volets";
import {
  formatDocumentObligatoireRemovalNotice,
  type DocumentObligatoire,
} from "../domain/document-obligatoire";
import { DocumentCard } from "./document-card";

/** Ce que reçoit `DocumentObligatoireField` : le document à déposer. */
export interface DocumentObligatoireFieldProps {
  document: DocumentObligatoire;
}

/**
 * Un document obligatoire, dans « Mes documents » ou dans un autre volet : ses pièces vivent dans le
 * formulaire de « Mes documents », dont un dépôt annonce le statut.
 */
export function DocumentObligatoireField({ document }: DocumentObligatoireFieldProps) {
  const { form, describeStatutChange } = useDossierVolets().documents;
  const { field: name } = document;

  return (
    <Controller
      name={name}
      control={form.control}
      render={({ field }) => (
        <DocumentCard
          pieces={field.value}
          onChange={field.onChange}
          document={{
            ...document,
            removalNotice: formatDocumentObligatoireRemovalNotice(document),
          }}
          isRequired
          options={{ describeChange: (pieces) => describeStatutChange(name, pieces) }}
        />
      )}
    />
  );
}
