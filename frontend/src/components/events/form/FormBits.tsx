import type { ReactNode } from "react";
import { getErrorMessage } from "./eventFormTypes";

/** Small section heading used across the event form for a consistent rhythm. */
export const SectionHeading = ({ title, description, action }: { title: string; description?: string; action?: ReactNode }) => (
  <div className="flex items-baseline justify-between border-b pb-3">
    <h3 className="text-base font-semibold tracking-tight text-foreground">{title}</h3>
    {description && <span className="text-xs text-muted-foreground">{description}</span>}
    {action}
  </div>
);

/** Renders a react-hook-form error message, or nothing. */
export const FieldError = ({ error }: { error?: unknown }) =>
  error ? <p className="text-sm text-destructive">{getErrorMessage(error)}</p> : null;
