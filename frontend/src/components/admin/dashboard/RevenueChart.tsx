import type { AdminStats } from "../../../services/admin/adminService";
import { formatCurrency } from "../../../lib/format";

const monthLabel = (key: string) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, (month || 1) - 1, 1).toLocaleString(undefined, { month: "short" });
};

/** Stacked monthly bars: subscriptions and event tickets. */
export function RevenueChart({ data }: { data: AdminStats["revenue"]["monthly"] }) {
  const max = Math.max(1, ...data.map((row) => row.subscriptions + row.tickets));
  return (
    <div>
      <div className="flex h-48 items-end gap-2 sm:gap-4" role="img" aria-label="Revenue for the last six months">
        {data.map((row) => {
          const total = row.subscriptions + row.tickets;
          return (
            <div key={row.month} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-medium tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {formatCurrency(total)}
              </span>
              <div className="flex w-full max-w-12 flex-col justify-end overflow-hidden rounded-t-md bg-muted" style={{ height: "100%" }}>
                <div className="w-full bg-sky-500" style={{ height: `${(row.tickets / max) * 100}%` }} title={`Tickets: ${formatCurrency(row.tickets)}`} />
                <div
                  className="w-full bg-primary"
                  style={{ height: `${(row.subscriptions / max) * 100}%` }}
                  title={`Subscriptions: ${formatCurrency(row.subscriptions)}`}
                />
              </div>
              <span className="text-xs text-muted-foreground">{monthLabel(row.month)}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary" /> Subscriptions
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-sky-500" /> Event tickets
        </span>
      </div>
    </div>
  );
}
