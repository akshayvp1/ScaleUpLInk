import { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import { profilePath } from "../lib/profilePath";
import { useCurrentUser } from "./useCurrentUser";

/**
 * Returns `openProfile(userId)` for places that can't hold a link (inside a
 * <button>, or after closing an overlay). Your own id opens your own profile.
 */
export function useOpenProfile() {
  const navigate = useNavigate();
  const { id: currentUserId } = useCurrentUser();
  return useCallback(
    (userId?: string | null) => {
      if (userId) navigate(profilePath(userId, currentUserId));
    },
    [navigate, currentUserId]
  );
}
