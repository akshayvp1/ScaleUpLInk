import { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { UserX } from "lucide-react";

import { EmptyState } from "../../components/common/EmptyState";
import { searchService } from "../../services/search/searchService";

/** Shareable profile links: /u/:username → /profile/:id */
export default function UsernameRedirect() {
  const { username = "" } = useParams();
  const [target, setTarget] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    searchService
      .resolveUsername(username)
      .then((id) => !cancelled && setTarget(id))
      .catch(() => !cancelled && setNotFound(true));
    return () => {
      cancelled = true;
    };
  }, [username]);

  if (target) return <Navigate to={`/profile/${target}`} replace />;
  if (notFound) {
    return (
      <EmptyState
        icon={<UserX className="size-6" />}
        title="Profile not found"
        description={`No one is using @${username} right now.`}
      />
    );
  }
  return <div className="mx-auto mt-16 size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-label="Loading" />;
}
