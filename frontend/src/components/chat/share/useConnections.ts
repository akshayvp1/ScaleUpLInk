import { useEffect, useMemo, useState } from "react";
import chatService from "../../../services/chat/chatService";
import type { UserList } from "../../../types/chat/types";

/** The current user's connections (excluding themselves), filtered by name or email. */
export function useConnections(currentUserId: string | null, query: string) {
  const [users, setUsers] = useState<UserList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    void chatService.getUsers().then((result) => {
      if (!active) return;
      if (result.success && result.data) {
        setUsers(result.data.filter((user) => user._id !== currentUserId));
      } else {
        setError(result.message || "Could not load your connections.");
      }
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [currentUserId]);

  const filteredUsers = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return users;
    return users.filter((user) => user.name?.toLowerCase().includes(term) || user.email?.toLowerCase().includes(term));
  }, [query, users]);

  return { filteredUsers, isLoading, error };
}
