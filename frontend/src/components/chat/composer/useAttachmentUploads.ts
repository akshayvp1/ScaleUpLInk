import { useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { usePlatformSettings } from "../../../context/PlatformSettingsContext";
import { isUploadConfigured, uploadAttachment, validateAttachment } from "../../../lib/media";
import type { ChatAttachmentPayload } from "./composerTypes";

export interface PendingUpload {
  id: string;
  name: string;
  size: number;
  progress: number;
  controller: AbortController;
}

/** Uploads chat attachments with progress and cancel, then hands the result to `onUploaded`. */
export function useAttachmentUploads(onUploaded: (payload: ChatAttachmentPayload) => void) {
  const { settings } = usePlatformSettings();
  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const onUploadedRef = useRef(onUploaded);
  onUploadedRef.current = onUploaded;

  const upload = async (file: File, duration?: number) => {
    const problem = validateAttachment(file, settings.uploads);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (!isUploadConfigured) {
      toast.error("File sharing isn't set up yet. Please contact support.");
      return;
    }

    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const controller = new AbortController();
    setUploads((list) => [...list, { id, name: file.name, size: file.size, progress: 0, controller }]);

    try {
      const uploaded = await uploadAttachment(file, {
        folder: "chat",
        signal: controller.signal,
        onProgress: (progress) => setUploads((list) => list.map((item) => (item.id === id ? { ...item, progress } : item))),
      });
      onUploadedRef.current({
        type: uploaded.kind,
        fileUrl: uploaded.url,
        fileName: uploaded.fileName,
        fileSize: uploaded.fileSize,
        mimeType: uploaded.mimeType,
        duration: duration ?? uploaded.duration,
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error(error instanceof Error ? error.message : "Upload failed");
      }
    } finally {
      setUploads((list) => list.filter((item) => item.id !== id));
    }
  };

  const uploadFiles = (files: FileList | null) => {
    Array.from(files ?? [])
      .slice(0, 10)
      .forEach((file) => void upload(file));
  };

  return { uploads, upload, uploadFiles };
}
