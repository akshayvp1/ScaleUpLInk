export interface ChatAttachmentPayload {
  type: "image" | "video" | "audio" | "file";
  fileUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  duration?: number;
}

export type ComposerPanel = "emoji" | "sticker" | "attach" | null;
