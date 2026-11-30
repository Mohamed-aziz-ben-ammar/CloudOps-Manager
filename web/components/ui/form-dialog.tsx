"use client";
import * as React from "react";
import { Dialog, DialogContent } from "./dialog";
import { Button } from "./button";

interface FormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  submitLabel: string;
  submitting: boolean;
  /** Server-side error (e.g. a conflict) shown above the buttons. */
  error?: string | null;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  children: React.ReactNode;
}

/** Modal form shell: consistent layout, error banner, and busy state for create/edit flows. */
export function FormDialog({ open, onOpenChange, title, description, submitLabel, submitting, error, onSubmit, children }: FormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => { if (!submitting) onOpenChange(next); }}>
      <DialogContent title={title} description={description}>
        <form onSubmit={onSubmit} noValidate className="mt-5 space-y-4">
          {children}
          {error && <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
            <Button type="submit" loading={submitting}>{submitLabel}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
