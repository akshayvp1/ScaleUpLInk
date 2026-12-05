import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-hot-toast";

import type { RootState } from "../../redux/app/store";
import { setTempUser } from "../../redux/features/auth/tempSlice";
import { UserRole, type IUser } from "../../types/auth/auth.types";
import authService from "../../services/user/authService";
import postService from "../../services/post/postService";
import { searchService } from "../../services/search/searchService";
import { getErrorMessage } from "../../lib/apiError";

export interface ProfileData extends IUser {
  type: UserRole;
}

const DEFAULT_PROFILE: ProfileData = {
  type: UserRole.ENTREPRENEUR,
  name: "Guest User",
  email: "",
  followers: [],
  following: [],
};

const toProfileData = (user: IUser | null): ProfileData =>
  user ? { ...user, type: user.role ?? UserRole.ENTREPRENEUR } : DEFAULT_PROFILE;

/** The signed-in user's profile (from Redux), its edit draft, and save / saved-post actions. */
export function useOwnProfile() {
  const dispatch = useDispatch();
  const currentUser = useSelector((state: RootState) => state.tempUser.tempUser) as IUser | null;

  const [profile, setProfile] = useState<ProfileData>(() => toProfileData(currentUser));
  const [draft, setDraft] = useState<ProfileData>(profile);
  const [usernameValid, setUsernameValid] = useState(true);

  useEffect(() => {
    if (!currentUser) return;
    setProfile(toProfileData(currentUser));
    setDraft(toProfileData(currentUser));
  }, [currentUser]);

  const updateDraft = (patch: Partial<ProfileData>) => setDraft((prev) => ({ ...prev, ...patch }));

  /** Starts editing from the saved profile, dropping any abandoned edits. */
  const resetDraft = () => setDraft(profile);

  /** Returns true when the profile was saved. */
  const saveProfile = async (): Promise<boolean> => {
    try {
      if (!draft.name) {
        toast.error("Name cannot be empty");
        return false;
      }
      const usernameChanged = Boolean(draft.username) && draft.username !== profile.username;
      if (usernameChanged && !usernameValid) {
        toast.error("Choose an available username first");
        return false;
      }
      if (usernameChanged && draft.username) {
        await searchService.changeUsername(draft.username);
      }

      await authService.updateDetail({
        name: draft.name,
        contactNumber: draft.contactNumber,
        profileImage: draft.profileImage,
        bio: draft.bio,
        email: draft.email,
      });
      setProfile(draft);
      dispatch(setTempUser({ tempUser: draft }));
      toast.success("Profile updated successfully!");
      return true;
    } catch (error) {
      console.error("Error saving profile:", error);
      toast.error(getErrorMessage(error, "Failed to save profile changes"));
      return false;
    }
  };

  const toggleSavedPost = async (postId: string) => {
    const previous = profile.savedPost ?? [];
    const currentlySaved = previous.includes(postId);
    const optimistic = currentlySaved ? previous.filter((id) => id !== postId) : [...previous, postId];

    setProfile((prev) => ({ ...prev, savedPost: optimistic }));

    try {
      const { savedPost } = await postService.savePost(postId);
      setProfile((prev) => ({ ...prev, savedPost }));
      setDraft((prev) => ({ ...prev, savedPost }));
      if (currentUser) dispatch(setTempUser({ tempUser: { ...currentUser, savedPost } }));
      toast.success(currentlySaved ? "Removed from saved" : "Post saved");
    } catch (error) {
      console.error("Error saving post:", error);
      setProfile((prev) => ({ ...prev, savedPost: previous }));
      toast.error("Failed to update saved post");
    }
  };

  return {
    currentUser,
    profile,
    draft,
    updateDraft,
    resetDraft,
    setUsernameValid,
    saveProfile,
    toggleSavedPost,
  };
}
