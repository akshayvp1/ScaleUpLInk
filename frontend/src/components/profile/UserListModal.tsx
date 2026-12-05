import { useNavigate } from "react-router-dom";

import UserAvatar from "../common/UserAvatar";
import ProfileModal from "./ProfileModal";
import type { ProfileListUser } from "./profileUtils";

interface UserListModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  users: ProfileListUser[];
  isLoading: boolean;
}

/** List of users (e.g. connections); clicking one opens their profile. */
export function UserListModal({ isOpen, onClose, title, users, isLoading }: UserListModalProps) {
  const navigate = useNavigate();

  const openProfile = (userId: string) => {
    onClose();
    navigate(`/profile/${userId}`);
  };

  return (
    <ProfileModal isOpen={isOpen} onClose={onClose} title={title}>
      {isLoading ? (
        <div className="py-8 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
        </div>
      ) : users.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground">No {title.toLowerCase()} yet.</p>
      ) : (
        <div className="max-h-[60dvh] space-y-1 overflow-y-auto">
          {users.map((user) => (
            <div
              key={user._id}
              className="flex cursor-pointer items-center rounded-xl p-2 transition-colors hover:bg-muted"
              onClick={() => openProfile(user._id)}
            >
              <UserAvatar
                name={user.name}
                src={user.profileImage}
                className="mr-3 ring-1 ring-border"
              />
              <div>
                <p className="text-sm font-medium text-foreground">{user.name || "Unnamed User"}</p>
                <p className="text-xs text-muted-foreground">
                  {user.profession || user.role || "No profession"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </ProfileModal>
  );
}

export default UserListModal;
