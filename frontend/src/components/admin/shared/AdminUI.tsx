import type { ElementType, ReactNode } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, Inbox, RefreshCw, Search } from "lucide-react";

import { Card } from "../../ui/card";
import { Badge } from "../../ui/badge";
import { Button } from "../../ui/button";
import { Input } from "../../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import { Skeleton } from "../../ui/skeleton";
import { EmptyState } from "../../common/EmptyState";
import { cn } from "../../../lib/utils";

/* ------------------------------------------------------------------ stats */

interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ElementType;
  tone?: "primary" | "emerald" | "amber" | "rose" | "sky";
}

const TONES: Record<NonNullable<StatCardProps["tone"]>, string> = {
  primary: "bg-primary/10 text-primary",
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
};

export function StatCard({ label, value, hint, icon: Icon, tone = "primary" }: StatCardProps) {
  return (
    <Card className="flex flex-row items-start gap-4 p-4 sm:p-5">
      <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", TONES[tone])}>
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold tabular-nums">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
    </Card>
  );
}

/* ----------------------------------------------------------------- status */

export type StatusTone = "success" | "warning" | "danger" | "neutral" | "info";

const STATUS_TONES: Record<StatusTone, string> = {
  success: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  danger: "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  info: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  neutral: "border-border bg-muted text-muted-foreground",
};

export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <Badge variant="outline" className={cn("font-medium", STATUS_TONES[tone])}>
      {children}
    </Badge>
  );
}

/* ---------------------------------------------------------------- toolbar */

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterConfig {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  label: string;
}

interface ListToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  placeholder?: string;
  filters?: FilterConfig[];
  total?: number;
}

export function ListToolbar({ search, onSearchChange, placeholder = "Search…", filters = [], total }: ListToolbarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={placeholder}
          className="pl-9"
          aria-label={placeholder}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {filters.map((filter) => (
          <Select key={filter.label} value={filter.value} onValueChange={filter.onChange}>
            <SelectTrigger className="w-full min-w-36 sm:w-auto" aria-label={filter.label}>
              <SelectValue placeholder={filter.label} />
            </SelectTrigger>
            <SelectContent>
              {filter.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
        {typeof total === "number" && (
          <span className="whitespace-nowrap text-sm text-muted-foreground">{total.toLocaleString()} results</span>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- pagination */

interface PaginationBarProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}

export function PaginationBar({ page, totalPages, onPageChange, disabled }: PaginationBarProps) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-2 pt-2">
      <p className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => onPageChange(page - 1)} disabled={disabled || page <= 1}>
          <ChevronLeft /> Previous
        </Button>
        <Button variant="outline" size="sm" onClick={() => onPageChange(page + 1)} disabled={disabled || page >= totalPages}>
          Next <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- data state */

interface DataStateProps {
  loading: boolean;
  error: string | null;
  isEmpty: boolean;
  onRetry: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  skeleton?: ReactNode;
  children: ReactNode;
}

/** Renders loading, error and empty states so pages only describe the happy path. */
export function DataState({
  loading,
  error,
  isEmpty,
  onRetry,
  emptyTitle = "Nothing here yet",
  emptyDescription = "Try changing the filters or search.",
  skeleton,
  children,
}: DataStateProps) {
  if (loading && isEmpty) {
    return (
      skeleton ?? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      )
    );
  }
  if (error) {
    return (
      <EmptyState
        icon={<AlertCircle className="size-6 text-destructive" />}
        title="Something went wrong"
        description={error}
        action={
          <Button variant="outline" onClick={onRetry}>
            <RefreshCw /> Try again
          </Button>
        }
      />
    );
  }
  if (isEmpty) {
    return <EmptyState icon={<Inbox className="size-6" />} title={emptyTitle} description={emptyDescription} />;
  }
  return <div className={cn("transition-opacity", loading && "pointer-events-none opacity-60")}>{children}</div>;
}
