import React, { useState } from "react";
import { toast } from "react-hot-toast";
import { Plus, Settings } from "lucide-react";

import postService from "../../services/post/postService";
import ShareModal from "./ShareModal";
import ChangePasswordModal from "../profile/ChangePasswordModal";
import ConnectionActions from "../profile/ConnectionActions";
import EditProfileDialog from "../profile/EditProfileDialog";
import ProfileAbout from "../profile/ProfileAbout";
import ProfileHeader, { AvatarPlaceholder } from "../profile/ProfileHeader";
import ProfilePostsGrid from "../profile/ProfilePostsGrid";
import ProfileStats from "../profile/ProfileStats";
import ProfileTabs, { type ProfileTab } from "../profile/ProfileTabs";
import UserListModal from "../profile/UserListModal";
import PostDetailModal from "../profile/post-detail/PostDetailModal";
import { confirmDeletePost } from "../profile/confirmDeletePost";
import { getPostAuthor, getPostOwnerId, getUserId } from "../profile/profileUtils";
import { useOpenChat } from "../profile/useOpenChat";
import { useOwnProfile } from "../profile/useOwnProfile";
import { usePostComments } from "../profile/usePostComments";
import { useProfileConnection } from "../profile/useProfileConnection";
import { useProfilePosts } from "../profile/useProfilePosts";

type OpenModal = "edit" | "password" | "connections" | null;

const ProfileComponent: React.FC = () => {
  const own = useOwnProfile();
  const { profile, currentUser } = own;
  const profileId = getUserId(profile);
  const viewerId = getUserId(currentUser);

  const [activeTab, setActiveTab] = useState<ProfileTab>("posts");
  const [openModal, setOpenModal] = useState<OpenModal>(null);
  const [shareTargetPostId, setShareTargetPostId] = useState<string | null>(null);

  const postsState = useProfilePosts(profileId, { notify: true });
  const { posts, selectedPost, setSelectedPost } = postsState;
  const comments = usePostComments(selectedPost?._id);
  const connection = useProfileConnection({
    userId: profileId,
    displayName: profile.name,
    isSignedIn: Boolean(currentUser),
    signInMessage: "You must be logged in",
  });
  const openChat = useOpenChat();

  const isOwnProfile = viewerId === profileId || !profile._id;
  const isOwnPost = (post: Parameters<typeof getPostOwnerId>[0]) => getPostOwnerId(post) === viewerId;
  const closeModal = () => setOpenModal(null);

  const openEditor = () => {
    own.resetDraft();
    setOpenModal("edit");
  };

  const handleSaveProfile = async () => {
    if (await own.saveProfile()) closeModal();
  };

  const handleDeletePost = (postId: string) =>
    confirmDeletePost(() => void postsState.deletePost(postId));

  const handleAddComment = async (text: string): Promise<boolean> => {
    const postId = selectedPost?._id;
    if (!text.trim() || !postId || !currentUser) return false;
    try {
      comments.appendComment(await postService.addComment(postId, text));
      postsState.incrementComments(postId);
      toast.success("Comment added!");
      return true;
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to add comment");
      return false;
    }
  };

  const selectedId = selectedPost?._id;
  const author = getPostAuthor(selectedPost) ?? {};

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-3 pb-10 sm:px-5">
      <ProfileHeader
        profile={profile}
        avatarFallback={
          <AvatarPlaceholder onClick={openEditor}>
            <Plus className="h-10 w-10 text-muted-foreground" />
          </AvatarPlaceholder>
        }
        actions={
          isOwnProfile ? (
            <>
              <button
                type="button"
                onClick={openEditor}
                className="rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
              >
                Edit profile
              </button>
              <button
                type="button"
                aria-label="Change password"
                onClick={() => setOpenModal("password")}
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <Settings className="h-5 w-5" />
              </button>
            </>
          ) : (
            <ConnectionActions
              status={connection.status}
              isBusy={connection.isBusy}
              onConnect={() => void connection.connect()}
              onCancel={() => void connection.cancel()}
              onRespond={(accept) => void connection.respond(accept)}
              onMessage={() => openChat({ ...profile, _id: profileId })}
            />
          )
        }
        stats={
          <ProfileStats
            postsCount={posts.length}
            connectionsCount={connection.connections.length}
            onConnectionsClick={() => setOpenModal("connections")}
          />
        }
      />

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
        <ProfileTabs active={activeTab} onChange={setActiveTab} />
        <div className="space-y-6 p-5 sm:p-6">
          {activeTab === "about" ? (
            <ProfileAbout profile={profile} showContactDetails />
          ) : (
            <ProfilePostsGrid
              posts={posts}
              isLoading={postsState.isLoading}
              error={postsState.error}
              onSelect={setSelectedPost}
              canDelete={isOwnPost}
              onDelete={handleDeletePost}
            />
          )}
        </div>
      </div>

      <EditProfileDialog
        isOpen={openModal === "edit"}
        onClose={closeModal}
        draft={own.draft}
        currentUsername={profile.username}
        onChange={own.updateDraft}
        onUsernameValidityChange={own.setUsernameValid}
        onSave={() => void handleSaveProfile()}
      />
      <PostDetailModal
        post={selectedPost}
        author={author}
        comments={comments.comments}
        isLoadingComments={comments.isLoading}
        onClose={() => setSelectedPost(null)}
        onDelete={selectedId && isOwnPost(selectedPost) ? () => handleDeletePost(selectedId) : undefined}
        onLike={() => selectedId && void postsState.toggleLike(selectedId)}
        onShare={() => selectedId && setShareTargetPostId(selectedId)}
        onToggleSave={() => selectedId && void own.toggleSavedPost(selectedId)}
        isSaved={Boolean(selectedId && profile.savedPost?.includes(selectedId))}
        onAddComment={handleAddComment}
      />
      <ChangePasswordModal isOpen={openModal === "password"} onClose={closeModal} />
      <UserListModal
        isOpen={openModal === "connections"}
        onClose={closeModal}
        title="Connections"
        users={connection.users}
        isLoading={connection.isListLoading}
      />
      <ShareModal
        isOpen={shareTargetPostId !== null}
        onClose={() => setShareTargetPostId(null)}
        postId={shareTargetPostId}
      />
    </div>
  );
};

export default ProfileComponent;
