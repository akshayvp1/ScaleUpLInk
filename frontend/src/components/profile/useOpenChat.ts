import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import { setSelectedContact } from "../../redux/features/chat/chatSlice";
import { setSelectedGroup } from "../../redux/features/chat/groupSlice";
import type { UserList } from "../../types/chat/types";

/** Opens a direct chat with a user (only offered once a connection is accepted). */
export function useOpenChat() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  return (user: { _id?: string; name?: string | null; email?: string | null }) => {
    if (!user._id) return;

    const contact: UserList = {
      _id: user._id,
      name: user.name || "User",
      email: user.email || "",
    };

    dispatch(setSelectedGroup(null));
    dispatch(setSelectedContact(contact));
    navigate(`/chat?userId=${encodeURIComponent(contact._id)}`);
  };
}
