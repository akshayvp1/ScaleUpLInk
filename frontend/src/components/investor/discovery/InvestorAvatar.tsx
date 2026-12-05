import { useState } from "react";
import { initials } from "../../../lib/format";
import type { InvestorSummary } from "../../../services/investor/investorService";

/** Investor photo, falling back to initials when missing or broken. */
export function InvestorAvatar({ investor }: { investor: InvestorSummary }) {
  const [broken, setBroken] = useState(false);

  if (investor.profileImage && !broken) {
    return (
      <img
        src={investor.profileImage}
        alt={investor.name}
        className="h-14 w-14 rounded-2xl object-cover ring-1 ring-border"
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-base font-bold text-primary ring-1 ring-primary/20">
      {initials(investor.name?.trim() || "Investor")}
    </div>
  );
}

export default InvestorAvatar;
