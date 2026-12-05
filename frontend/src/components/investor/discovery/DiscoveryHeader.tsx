import { Briefcase, Search } from "lucide-react";
import { Input } from "../../ui/input";
import type { InvestorSort } from "./useInvestorDiscovery";

interface DiscoveryHeaderProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  sort: InvestorSort;
  onSortChange: (value: InvestorSort) => void;
}

/** Page title with the search box and sort selector. */
export function DiscoveryHeader({ searchTerm, onSearchChange, sort, onSortChange }: DiscoveryHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="mb-2 flex items-center gap-2 text-primary">
          <Briefcase className="h-5 w-5" />
          <span className="text-xs font-semibold uppercase tracking-wider">Investor network</span>
        </div>
        <h1 className="text-2xl font-extrabold text-foreground [font-family:var(--font-display)] md:text-3xl">
          Discover investors
        </h1>
        <p className="mt-1 max-w-xl text-sm text-muted-foreground">
          Find investors who match your stage and industry, send a connection request, and unlock direct messaging
          once they accept.
        </p>
      </div>

      <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search name, company, focus..."
            className="rounded-xl bg-muted pl-9"
            aria-label="Search investors"
          />
        </div>

        <select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as InvestorSort)}
          className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground outline-none focus:border-primary"
          aria-label="Sort investors"
        >
          <option value="newest">Newest first</option>
          <option value="name">Name A-Z</option>
          <option value="company">Company A-Z</option>
        </select>
      </div>
    </div>
  );
}

export default DiscoveryHeader;
