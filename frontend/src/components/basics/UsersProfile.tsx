import React, { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { ArrowLeft, Lock, User } from "lucide-react";

import type { RootState } from "../../redux/app/store";
import { UserRole, type IUser } from "../../types/auth/auth.types";
import ConnectionActions from "../profile/ConnectionActions";
import ProfileAbout from "../profile/ProfileAbout";
import ProfileHeader, { AvatarPlaceholder } from "../profile/ProfileHeader";
import ProfilePostsGrid from "../profile/ProfilePostsGrid";
import ProfileStats from "../profile/ProfileStats";
import ProfileTabs, { type ProfileTab } from "../profile/ProfileTabs";
import UserListModal from "../profile/UserListModal";
import PostDetailModal from "../profile/post-detail/PostDetailModal";
import { useOpenChat } from "../profile/useOpenChat";
import { usePostComments } from "../profile/usePostComments";
import { useProfileConnection } from "../profile/useProfileConnection";
import { useProfilePosts } from "../profile/useProfilePosts";
import { useUserProfile } from "../profile/useUserProfile";
import { useCurrentUser } from "../../hooks/useCurrentUser";

const OtherProfileComponent: React.FC = () => {
  const { id: userId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const currentUser = useSelector((state: RootState) => state.tempUser.tempUser) as IUser | null;

  const { profile, isLoading, error } = useUserProfile(userId);
  const postsState = useProfilePosts(userId);
  const { posts, selectedPost, setSelectedPost } = postsState;
  const comments = usePostComments(selectedPost?._id);
  const connection = useProfileConnection({
    userId,
    displayName: profile?.name,
    isSignedIn: Boolean(currentUser?._id),
    signInMessage: "Please log in to connect with people",
  });
  const openChat = useOpenChat();

  const [activeTab, setActiveTab] = useState<ProfileTab>("posts");
  const [isConnectionsOpen, setIsConnectionsOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="mx-auto flex min-h-[60dvh] max-w-4xl flex-col items-center justify-center px-6 text-center">
        <p className="mb-2 font-medium text-foreground">{error || "Profile not found."}</p>
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="mt-2 rounded-lg border border-border px-4 py-2 text-sm text-foreground transition-colors hover:bg-accent"
        >
          Go back
        </button>
      </div>
    );
  }

  const isConnected = connection.status.status === "accepted";
  const selectedId = selectedPost?._id;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-3 pb-10 sm:px-5">
      <div className="pt-6">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> Back
        </button>
      </div>

      <ProfileHeader
        profile={profile}
        avatarFallback={
          <AvatarPlaceholder>
            <User className="h-10 w-10 text-muted-foreground" />
          </AvatarPlaceholder>
        }
        actions={
          <ConnectionActions
            status={connection.status}
            isBusy={connection.isBusy}
            onConnect={() => void connection.connect()}
            onCancel={() => void connection.cancel()}
            onRespond={(accept) => void connection.respond(accept)}
            onMessage={() => openChat({ ...profile, _id: profile._id || profile.id || userId })}
            onRemove={() => void connection.remove()}
          />
        }
        stats={
          <ProfileStats
            postsCount={posts.length}
            connectionsCount={connection.connections.length}
            onConnectionsClick={() => setIsConnectionsOpen(true)}
          />
        }
        footer={
          profile.role === UserRole.INVESTOR &&
          !isConnected && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              Connect to unlock full investor details and messaging
            </p>
          )
        }
      />

      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-soft">
        <ProfileTabs active={activeTab} onChange={setActiveTab} />
        <div className="space-y-6 p-5 sm:p-6">
          {activeTab === "about" ? (
            <ProfileAbout profile={profile} />
          ) : (
            <ProfilePostsGrid
              posts={posts}
              isLoading={postsState.isLoading}
              error={postsState.error}
              onSelect={setSelectedPost}
            />
          )}
        </div>
      </div>

      <PostDetailModal
        post={selectedPost}
        author={{ name: profile.name, profileImage: profile.profileImage }}
        comments={comments.comments}
        isLoadingComments={comments.isLoading}
        onClose={() => setSelectedPost(null)}
        onLike={() => selectedId && void postsState.toggleLike(selectedId)}
      />
      <UserListModal
        isOpen={isConnectionsOpen}
        onClose={() => setIsConnectionsOpen(false)}
        title="Connections"
        users={connection.users}
        isLoading={connection.isListLoading}
      />
    </div>
  );
};

/** Your own id opens your editable profile instead of the visitor view. */
const UserProfileRoute: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { id: currentUserId } = useCurrentUser();
  if (id && currentUserId && id === currentUserId) return <Navigate to="/profile" replace />;
  return <OtherProfileComponent key={id} />;
};

export default UserProfileRoute;
