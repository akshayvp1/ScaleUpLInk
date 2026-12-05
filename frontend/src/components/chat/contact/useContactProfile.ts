import { useEffect, useState } from "react";
import authService from "../../../services/user/authService";
import type { IUser } from "../../../types/auth/auth.types";

/** Loads the full profile behind a chat contact; failures leave `profile` null. */
export function useContactProfile(userId: string) {
  const [profile, setProfile] = useState<IUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    authService
      .getUserById(userId)
      .then((fullProfile) => {
        if (!cancelled) setProfile(fullProfile);
      })
      .catch(() => {
        // The contact list data still renders a useful screen.
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return { profile, isLoading };
}
