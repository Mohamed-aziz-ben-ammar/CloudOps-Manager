"use client";
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

interface DialogContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  title: string;
  description?: string;
  /** "drawer" slides in from the left (mobile navigation). */
  variant?: "modal" | "drawer";
  hideTitle?: boolean;
}

export function DialogContent({ title, description, variant = "modal", hideTitle, className, children, ...props }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] data-[state=open]:animate-[fade-in_150ms_ease-out] data-[state=closed]:animate-[fade-out_120ms_ease-in]" />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 border border-border bg-popover shadow-pop focus:outline-none",
          variant === "modal" &&
            "left-1/2 top-1/2 max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl p-6 data-[state=open]:animate-[pop-in_180ms_cubic-bezier(0.16,1,0.3,1)] data-[state=closed]:animate-[pop-out_120ms_ease-in]",
          variant === "drawer" &&
            "inset-y-0 left-0 w-72 max-w-[85vw] overflow-y-auto data-[state=open]:animate-[drawer-in_220ms_cubic-bezier(0.16,1,0.3,1)] data-[state=closed]:animate-[drawer-out_160ms_ease-in]",
          className,
        )}
        {...props}
      >
        <DialogPrimitive.Title className={cn(hideTitle ? "sr-only" : "text-base font-semibold tracking-tight")}>{title}</DialogPrimitive.Title>
        <DialogPrimitive.Description className={cn(description && !hideTitle ? "mt-1 text-sm text-muted-foreground" : "sr-only")}>
          {description ?? title}
        </DialogPrimitive.Description>
        {children}
        {variant === "modal" && (
          <DialogPrimitive.Close className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label="Close">
            <X className="size-4" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
