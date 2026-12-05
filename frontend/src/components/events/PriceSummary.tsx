import { Separator } from "../ui/separator";
import { cn } from "../../lib/utils";
import { formatRupees } from "./money";

export interface PriceLine {
  label: string;
  amount: number;
  /** Renders the amount as a deduction ("-₹10.00"). */
  negative?: boolean;
  className?: string;
}

interface PriceSummaryProps {
  lines: PriceLine[];
  totalLabel?: string;
  total: number;
  className?: string;
  separatorClassName?: string;
}

/** Subtotal / fees / discounts followed by a bold total. */
export function PriceSummary({
  lines,
  totalLabel = "Total",
  total,
  className,
  separatorClassName = "my-3 bg-muted",
}: PriceSummaryProps) {
  return (
    <div className={cn("text-sm", className)}>
      {lines.map((line) => (
        <div key={line.label} className={cn("flex justify-between text-muted-foreground", line.className)}>
          <span>{line.label}</span>
          <span>
            {line.negative ? "-" : ""}
            {formatRupees(line.amount)}
          </span>
        </div>
      ))}
      <Separator className={separatorClassName} />
      <div className="flex justify-between text-lg font-bold text-foreground">
        <span>{totalLabel}</span>
        <span>{formatRupees(total)}</span>
      </div>
    </div>
  );
}

export default PriceSummary;
