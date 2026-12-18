import * as React from "react";
import { ExternalLinkIcon } from "lucide-react";

/**
 * Un lien vers un autre site, ouvert dans un nouvel onglet et annoncé comme tel. Il ne porte
 * aucune apparence : il se pose dans un `Button asChild`.
 */
function ExternalLink({ children, ...props }: React.ComponentProps<"a">) {
  return (
    <a data-slot="external-link" target="_blank" rel="noopener noreferrer" {...props}>
      {children}
      <span className="sr-only"> (nouvelle fenêtre)</span>
      <ExternalLinkIcon aria-hidden="true" />
    </a>
  );
}

export { ExternalLink };
