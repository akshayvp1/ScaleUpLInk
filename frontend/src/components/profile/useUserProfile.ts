import { useEffect, useState } from "react";

import authService from "../../services/user/authService";
import type { IUser } from "../../types/auth/auth.types";

/** Loads another user's public profile by id. */
export function useUserProfile(userId: string | undefined) {
  const [profile, setProfile] = useState<IUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    authService
      .getUserById(userId)
      .then((user) => {
        if (cancelled) return;
        if (user) setProfile(user);
        else setError("This profile could not be found.");
      })
      .catch((err) => {
        console.error("Error fetching profile:", err);
        if (!cancelled) setError("Failed to load this profile.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { profile, isLoading, error };
}
