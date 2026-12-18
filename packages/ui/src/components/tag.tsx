import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";

import { focusRing } from "@etape/ui/lib/focus";
import { cn } from "@etape/ui/lib/utils";

/*
 * Composant « Tag » du kit Figma (page Tag) : statut × importance × taille.
 * Chaque statut fournit ses quatre couleurs en variables, que l'importance
 * consomme ; d'où 7 + 4 variantes au lieu de 28 combinaisons.
 */
const tagVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center overflow-hidden rounded-full border border-transparent font-medium whitespace-nowrap transition-[color,box-shadow] [&>svg]:pointer-events-none [&>svg]:size-4",
  {
    variants: {
      status: {
        neutral:
          "[--tag-fg:var(--color-content-strong)] [--tag-muted:var(--color-muted)] [--tag-solid:var(--color-content-strong)] [--tag-solid-fg:var(--color-background)]",
        // Le neutre du kit sur un fond coloré : son fond adouci est blanc.
        white:
          "[--tag-fg:var(--color-content-strong)] [--tag-muted:var(--color-background)] [--tag-solid:var(--color-content-strong)] [--tag-solid-fg:var(--color-background)]",
        primary:
          "[--tag-fg:var(--color-primary)] [--tag-muted:var(--color-secondary)] [--tag-solid:var(--color-primary)] [--tag-solid-fg:var(--color-primary-foreground)]",
        success:
          "[--tag-fg:var(--color-success-text)] [--tag-muted:var(--color-success-muted)] [--tag-solid:var(--color-success)] [--tag-solid-fg:var(--color-success-foreground)]",
        info: "[--tag-fg:var(--color-info-text)] [--tag-muted:var(--color-info-muted)] [--tag-solid:var(--color-info)] [--tag-solid-fg:var(--color-info-foreground)]",
        warning:
          "[--tag-fg:var(--color-warning-text)] [--tag-muted:var(--color-warning-muted)] [--tag-solid:var(--color-warning)] [--tag-solid-fg:var(--color-warning-foreground)]",
        error:
          "[--tag-fg:var(--color-destructive-text)] [--tag-muted:var(--color-destructive-muted)] [--tag-solid:var(--color-destructive-text)] [--tag-solid-fg:var(--color-destructive-foreground)]",
      },
      importance: {
        subdued: "text-(--tag-fg)",
        default: "bg-(--tag-muted) text-(--tag-fg)",
        emphasized: "bg-(--tag-solid) text-(--tag-solid-fg)",
        bordered: "border-(--tag-fg) bg-(--tag-muted) text-(--tag-fg)",
      },
      size: {
        xs: "h-5 gap-1 px-2 text-xs font-normal [&>svg]:size-3",
        sm: "h-6 gap-1 px-2 text-xs",
        /** En haut d'une fenêtre (`front-office-dialog-modal` du kit). */
        md: "h-7 gap-1 px-2 text-sm",
        default: "h-8 gap-2 px-3 text-sm",
        lg: "h-10 gap-2 px-3 text-base",
      },
      // Extension ETAPE, hors kit : un libellé plus large que son conteneur passe à la ligne.
      multiline: {
        true: "h-auto shrink py-0.75 whitespace-normal",
        false: null,
      },
    },
    // Dans le kit, « subdued » n'a pas de padding horizontal, sauf en xsmall.
    compoundVariants: [
      { importance: "subdued", size: ["sm", "md", "default", "lg"], class: "px-0" },
      // Sur une ligne, une étiquette `multiline` garde la hauteur du kit.
      { multiline: true, size: "xs", class: "min-h-5 py-px" },
      { multiline: true, size: "sm", class: "min-h-6" },
      { multiline: true, size: "md", class: "min-h-7" },
      { multiline: true, size: "default", class: "min-h-8" },
      { multiline: true, size: "lg", class: "min-h-10" },
    ],
    defaultVariants: {
      status: "neutral",
      importance: "default",
      size: "default",
      multiline: false,
    },
  },
);

/** Les statuts d'une étiquette, pour les tables qui associent un état à son apparence. */
export type TagStatus = NonNullable<VariantProps<typeof tagVariants>["status"]>;

function Tag({
  className,
  status = "neutral",
  importance = "default",
  size = "default",
  multiline = false,
  asChild = false,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof tagVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="tag"
      data-status={status}
      data-importance={importance}
      data-size={size}
      className={cn(focusRing, tagVariants({ status, importance, size, multiline }), className)}
      {...props}
    />
  );
}

export { Tag, tagVariants };
