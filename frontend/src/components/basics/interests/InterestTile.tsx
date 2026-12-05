import { motion } from "framer-motion";
import { Check } from "lucide-react";

import { cn } from "../../../lib/utils";
import type { ProfessionalInterestOption } from "./interestOptions";

interface InterestTileProps {
  interest: ProfessionalInterestOption;
  selected: boolean;
  onToggle: (id: string) => void;
}

/** Toggleable interest card with a check badge when selected. */
export function InterestTile({ interest, selected, onToggle }: InterestTileProps) {
  return (
    <motion.button
      type="button"
      aria-pressed={selected}
      whileTap={{ scale: 0.98 }}
      onClick={() => onToggle(interest.id)}
      className={cn(
        "focus-visible:ring-ring/50 relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 p-3 text-center transition-colors outline-none focus-visible:ring-[3px]",
        selected
          ? "border-primary bg-primary/5 text-primary"
          : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
      )}
    >
      {selected && (
        <span className="bg-primary text-primary-foreground absolute top-2 right-2 flex size-5 items-center justify-center rounded-full">
          <Check className="size-3" />
        </span>
      )}
      <span className="text-foreground">{interest.icon}</span>
      <span className="text-xs font-medium">{interest.label}</span>
    </motion.button>
  );
}
