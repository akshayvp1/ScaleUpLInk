import type { ChatMessage, SharedPostPayload } from "../../../types/chat/types";
import type { ChatAttachmentPayload } from "../composer/composerTypes";

/** The message fields the composer can produce (valid for both DMs and groups). */
export type ComposerPayload = Pick<
  Partial<ChatMessage>,
  "text" | "type" | "fileUrl" | "fileName" | "fileSize" | "mimeType" | "duration" | "postId" | "postContent" | "postMedia" | "postAuthorName"
>;

/**
 * Turns composer actions (text, sticker, attachment, shared post) into payloads for `send`.
 * Typed text becomes the caption of an attachment or post, and the input is cleared.
 */
export function useComposerSend(draft: string, setDraft: (value: string) => void, send: (payload: ComposerPayload) => void) {
  const takeCaption = () => {
    const caption = draft.trim();
    if (caption) setDraft("");
    return caption;
  };

  return {
    sendText: () => {
      const text = draft.trim();
      if (!text) return;
      send({ text, type: "text" });
      setDraft("");
    },
    sendSticker: (sticker: string) => send({ text: sticker, type: "sticker" }),
    sendAttachment: (payload: ChatAttachmentPayload) =>
      send({
        text: takeCaption(),
        type: payload.type,
        fileUrl: payload.fileUrl,
        fileName: payload.fileName,
        fileSize: payload.fileSize,
        mimeType: payload.mimeType,
        duration: payload.duration,
      }),
    sendPost: (post: SharedPostPayload) =>
      send({
        text: takeCaption(),
        type: "post",
        postId: post.postId,
        postContent: post.postContent,
        postMedia: post.postMedia,
        postAuthorName: post.postAuthorName,
      }),
  };
}
