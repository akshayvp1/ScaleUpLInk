import { useCallback, useEffect, useRef, useState } from "react";

import feedService from "../services/feed/feedService";
import type { FeedPost, FeedScope } from "../types/feed.types";
import { getErrorMessage } from "../lib/apiError";
import { onAppEvent } from "../lib/appEvents";

interface FeedState {
  posts: FeedPost[];
  cursor: string | null;
  hasMore: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
}

const initialState: FeedState = {
  posts: [],
  cursor: null,
  hasMore: true,
  isLoading: true,
  isLoadingMore: false,
  error: null,
};

/** Cursor-paginated feed with local update helpers for optimistic UI. */
export function useFeed(scope: FeedScope, pageSize = 10) {
  const [state, setState] = useState<FeedState>(initialState);
  const requestId = useRef(0);
  // Latest state for callbacks, so loadMore stays stable between renders.
  const stateRef = useRef(state);
  stateRef.current = state;

  const loadFirstPage = useCallback(async () => {
    const id = ++requestId.current;
    setState({ ...initialState });
    try {
      const page = await feedService.getFeed(scope, null, pageSize);
      if (id !== requestId.current) return;
      setState({ ...initialState, posts: page.posts, cursor: page.nextCursor, hasMore: Boolean(page.nextCursor), isLoading: false });
    } catch (error) {
      if (id !== requestId.current) return;
      setState({ ...initialState, isLoading: false, hasMore: false, error: getErrorMessage(error, "Couldn't load the feed.") });
    }
  }, [scope, pageSize]);

  const loadMore = useCallback(async () => {
    const { cursor, hasMore, isLoading, isLoadingMore } = stateRef.current;
    if (!cursor || !hasMore || isLoading || isLoadingMore) return;

    const id = requestId.current;
    setState((prev) => ({ ...prev, isLoadingMore: true }));
    try {
      const page = await feedService.getFeed(scope, cursor, pageSize);
      if (id !== requestId.current) return;
      setState((prev) => {
        const known = new Set(prev.posts.map((post) => post._id));
        return {
          ...prev,
          posts: [...prev.posts, ...page.posts.filter((post) => !known.has(post._id))],
          cursor: page.nextCursor,
          hasMore: Boolean(page.nextCursor),
          isLoadingMore: false,
        };
      });
    } catch (error) {
      if (id !== requestId.current) return;
      setState((prev) => ({ ...prev, isLoadingMore: false, error: getErrorMessage(error) }));
    }
  }, [scope, pageSize]);

  useEffect(() => {
    void loadFirstPage();
  }, [loadFirstPage]);

  // Posts created anywhere in the app (e.g. the sidebar "Create" button).
  useEffect(
    () =>
      onAppEvent("feed:post-created", (post) => {
        if (scope === "saved") return;
        setState((prev) => ({ ...prev, posts: [post, ...prev.posts.filter((p) => p._id !== post._id)] }));
      }),
    [scope]
  );

  const updatePost = useCallback((postId: string, patch: Partial<FeedPost> | ((post: FeedPost) => Partial<FeedPost>)) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) =>
        post._id === postId ? { ...post, ...(typeof patch === "function" ? patch(post) : patch) } : post
      ),
    }));
  }, []);

  /** Applies a connection change to every post by the same author. */
  const updateAuthorConnection = useCallback((authorId: string, connectionStatus: FeedPost["connectionStatus"]) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.map((post) => (post.author._id === authorId ? { ...post, connectionStatus } : post)),
    }));
  }, []);

  const removePost = useCallback((postId: string) => {
    setState((prev) => ({ ...prev, posts: prev.posts.filter((post) => post._id !== postId) }));
  }, []);

  return { ...state, loadMore, reload: loadFirstPage, updatePost, updateAuthorConnection, removePost };
}
