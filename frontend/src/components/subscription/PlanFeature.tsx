import type { ReactNode } from "react";
import { Check } from "lucide-react";

/** One checkmarked line in a plan's feature list. */
export function Feature({ children }: { children: ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
      <span>{children}</span>
    </li>
  );
}
