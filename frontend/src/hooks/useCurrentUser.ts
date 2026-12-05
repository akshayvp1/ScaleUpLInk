import { useSelector } from "react-redux";
import type { RootState } from "../redux/app/store";

export interface CurrentUser {
  id: string | null;
  name: string;
  email?: string;
  role?: string | null;
  profileImage?: string;
  profession?: string;
}

/** The signed-in user from the auth store, normalised to one shape. */
export function useCurrentUser(): CurrentUser {
  const user = useSelector((state: RootState) => state.auth.user ?? state.tempUser.tempUser);
  const role = useSelector((state: RootState) => state.auth.role);

  return {
    id: user?._id ?? user?.id ?? null,
    name: user?.name ?? "You",
    email: user?.email,
    role: user?.role ?? role,
    profileImage: user?.profileImage,
    profession: user?.profession,
  };
}
