import type { ComponentProps } from "react";

import type { VoletId } from "../domain/volet-id";

interface VoletLinkProps extends ComponentProps<"a"> {
  voletId: VoletId;
}

/** Pour les tests : `VoletLink` sans routeur, le volet visé lisible dans `href`. */
export function VoletLink({ voletId, ...props }: VoletLinkProps) {
  return <a href={voletId} {...props} />;
}
