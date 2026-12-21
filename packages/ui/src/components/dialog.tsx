"use client";

import * as React from "react";
import { cva } from "class-variance-authority";
import { XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";

import { cn } from "@etape/ui/lib/utils";
import { Button } from "@etape/ui/components/button";

/** Les tailles de la fenêtre. */
const DIALOG_SIZE = {
  DEFAULT: "default",
  LG: "lg",
} as const;

type DialogSize = (typeof DIALOG_SIZE)[keyof typeof DIALOG_SIZE];

const dialogContentVariants = cva(
  "group/dialog-content bg-background data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] border shadow-lg duration-200 outline-none motion-reduce:animate-none!",
  {
    variants: {
      size: {
        [DIALOG_SIZE.DEFAULT]: "gap-4 rounded-lg p-6 sm:max-w-lg",
        [DIALOG_SIZE.LG]:
          "border-foreground/10 max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-xl p-0 sm:max-w-165",
      },
    },
  },
);

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 bg-overlay-neutral-50 fixed inset-0 z-50 motion-reduce:animate-none!",
        className,
      )}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  size = DIALOG_SIZE.DEFAULT,
  showCloseButton = size === DIALOG_SIZE.DEFAULT,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  /**
   * `lg` : la grande fenêtre du front-office (`front-office-dialog-modal` du kit) — 660 px,
   * marges de 36 px, titre en `heading-md`. Sa croix est celle de `DialogTopBar`.
   */
  size?: DialogSize;
  showCloseButton?: boolean;
}) {
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-size={size}
        className={cn(dialogContentVariants({ size }), className)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="ring-offset-background focus:ring-ring data-[state=open]:bg-accent data-[state=open]:text-muted-foreground absolute top-4 right-4 rounded-xs opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
            <span className="sr-only">Fermer</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

/** En haut d'une fenêtre `lg` : ce qui situe l'étape, une étiquette par exemple, et la croix. */
function DialogTopBar({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-top-bar"
      className={cn("flex items-center justify-between gap-4 px-5 pt-5 sm:px-9 sm:pt-9", className)}
      {...props}
    >
      {children}
      <DialogPrimitive.Close asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Fermer" className="ml-auto">
          <XIcon aria-hidden="true" />
        </Button>
      </DialogPrimitive.Close>
    </div>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn(
        "flex flex-col gap-2 text-center sm:text-left",
        "group-data-[size=lg]/dialog-content:gap-5 group-data-[size=lg]/dialog-content:p-5 group-data-[size=lg]/dialog-content:text-left sm:group-data-[size=lg]/dialog-content:p-9",
        className,
      )}
      {...props}
    />
  );
}

/** Entre l'en-tête et le pied d'une fenêtre `lg` : un formulaire, un encadré. */
function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn(
        "flex flex-col gap-5 group-data-[size=lg]/dialog-content:px-5 group-data-[size=lg]/dialog-content:pb-5 sm:group-data-[size=lg]/dialog-content:px-9 sm:group-data-[size=lg]/dialog-content:pb-9",
        className,
      )}
      {...props}
    />
  );
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
        "group-data-[size=lg]/dialog-content:border-t group-data-[size=lg]/dialog-content:p-5 sm:group-data-[size=lg]/dialog-content:px-9",
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Fermer</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-semibold group-data-[size=default]/dialog-content:text-lg group-data-[size=default]/dialog-content:leading-none",
        "group-data-[size=lg]/dialog-content:font-heading group-data-[size=lg]/dialog-content:text-heading-md",
        className,
      )}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-muted-foreground text-sm group-data-[size=lg]/dialog-content:text-base",
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTopBar,
  DialogTrigger,
};
