import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Loader2 } from "lucide-react";

import { RootState } from "../../redux/app/store";
import { DiscoveryHeader } from "./discovery/DiscoveryHeader";
import { InvestorCard, InvestorConnectAction } from "./discovery/InvestorCard";
import {
  DISCOVERY_GRID,
  DiscoveryEmpty,
  DiscoveryError,
  DiscoveryPagination,
  DiscoverySkeleton,
} from "./discovery/DiscoveryStates";
import { useInvestorDiscovery } from "./discovery/useInvestorDiscovery";
import { useInvestorConnections } from "./discovery/useInvestorConnections";

export default function InvestorDiscovery() {
  const navigate = useNavigate();
  const authUser = useSelector((state: RootState) => state.auth.user);
  const currentUserId = authUser?._id || authUser?.id || "";

  const { searchTerm, setSearchTerm, sort, setSort, page, setPage, result, isLoading, error, reload } =
    useInvestorDiscovery();
  const connections = useInvestorConnections(result.investors, currentUserId);
  const openProfile = (id: string) => navigate(`/profile/${id}`);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <DiscoveryHeader searchTerm={searchTerm} onSearchChange={setSearchTerm} sort={sort} onSortChange={setSort} />

      <div className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {isLoading ? "Loading investors..." : `${result.total} investor${result.total === 1 ? "" : "s"} found`}
        </span>
        {result.total > 0 && (
          <span>
            Page {result.page} of {result.totalPages}
          </span>
        )}
      </div>

      {error ? (
        <DiscoveryError message={error} onRetry={() => void reload()} />
      ) : isLoading ? (
        <DiscoverySkeleton />
      ) : result.investors.length === 0 ? (
        <DiscoveryEmpty />
      ) : (
        <div className={DISCOVERY_GRID}>
          {result.investors.map((investor) => (
            <InvestorCard
              key={investor._id}
              investor={investor}
              onOpenProfile={openProfile}
              action={
                <InvestorConnectAction
                  investor={investor}
                  status={connections.statusFor(investor._id)}
                  isBusy={connections.isBusy(investor._id)}
                  actions={connections}
                />
              }
            />
          ))}
        </div>
      )}

      {!isLoading && result.totalPages > 1 && (
        <DiscoveryPagination page={page} totalPages={result.totalPages} onPageChange={setPage} />
      )}

      {isLoading && result.investors.length > 0 && (
        <div className="mt-4 flex justify-center text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
      )}
    </div>
  );
}
