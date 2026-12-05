/**
 * Client-side uploads (Cloudinary unsigned upload preset).
 * Configure with VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.
 * Size limits come from the admin Settings (uploads section).
 */
const CLOUD_NAME = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim();
const UPLOAD_PRESET = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim();

export const isUploadConfigured = Boolean(CLOUD_NAME && UPLOAD_PRESET);

export type MediaKind = "image" | "video";
/** Everything chat can carry: media plus audio (songs, voice notes) and documents. */
export type FileKind = MediaKind | "audio" | "file";

export interface UploadLimitsMb {
  maxImageMb: number;
  maxVideoMb: number;
  maxFileMb: number;
}

export const DEFAULT_UPLOAD_LIMITS: UploadLimitsMb = { maxImageMb: 10, maxVideoMb: 100, maxFileMb: 25 };

export interface UploadedMedia {
  url: string;
  mediaType: MediaKind;
  /** Seconds, for videos. */
  duration?: number;
}

export interface UploadedFile {
  url: string;
  kind: FileKind;
  fileName: string;
  fileSize: number;
  mimeType: string;
  /** Seconds, for audio and video. */
  duration?: number;
}

/** Executables and scripts are never accepted, whatever their MIME type says. */
const BLOCKED_EXTENSIONS = /\.(exe|msi|bat|cmd|com|scr|ps1|sh|vbs|jar|apk|dll|js|mjs|html?|svg)$/i;

export function getMediaKind(file: File): MediaKind | null {
  if (file.type.startsWith("image/") && file.type !== "image/svg+xml") return "image";
  if (file.type.startsWith("video/")) return "video";
  return null;
}

export function getFileKind(file: File): FileKind {
  const media = getMediaKind(file);
  if (media) return media;
  if (file.type.startsWith("audio/")) return "audio";
  return "file";
}

const limitFor = (kind: FileKind, limits: UploadLimitsMb) =>
  kind === "image" ? limits.maxImageMb : kind === "video" ? limits.maxVideoMb : limits.maxFileMb;

const KIND_LABEL: Record<FileKind, string> = { image: "Images", video: "Videos", audio: "Audio files", file: "Files" };

/** Returns an error message, or null when the file is acceptable. */
export function validateMediaFile(
  file: File,
  allowed: MediaKind[] = ["image", "video"],
  limits: UploadLimitsMb = DEFAULT_UPLOAD_LIMITS
): string | null {
  const kind = getMediaKind(file);
  if (!kind || !allowed.includes(kind)) {
    return allowed.length === 1
      ? `Please choose ${allowed[0] === "image" ? "an image" : "a video"} file.`
      : "Please choose an image or video file.";
  }
  const maxMb = limitFor(kind, limits);
  if (file.size > maxMb * 1024 * 1024) return `${KIND_LABEL[kind]} must be smaller than ${maxMb} MB.`;
  return null;
}

/** Validation for chat attachments (any safe file type). */
export function validateAttachment(file: File, limits: UploadLimitsMb = DEFAULT_UPLOAD_LIMITS): string | null {
  if (BLOCKED_EXTENSIONS.test(file.name)) return "This file type can't be shared for security reasons.";
  if (file.size === 0) return "This file is empty.";
  const kind = getFileKind(file);
  const maxMb = limitFor(kind, limits);
  if (file.size > maxMb * 1024 * 1024) return `${KIND_LABEL[kind]} must be smaller than ${maxMb} MB.`;
  return null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Reads a video's length in seconds without uploading it. */
export function readVideoDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? video.duration : undefined);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(undefined);
    };
    video.src = url;
  });
}

interface CloudinaryResponse {
  secure_url?: string;
  duration?: number;
  error?: { message?: string };
}

/** Posts a file to Cloudinary and reports progress (0–100). XHR because fetch has no upload progress. */
function sendToCloudinary(
  file: File,
  resourceType: "image" | "video" | "raw" | "auto",
  options: { folder?: string; onProgress?: (percent: number) => void; signal?: AbortSignal }
): Promise<CloudinaryResponse & { secure_url: string }> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    return Promise.reject(
      new Error("Uploads are not configured. Set VITE_CLOUDINARY_CLOUD_NAME and VITE_CLOUDINARY_UPLOAD_PRESET.")
    );
  }

  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", UPLOAD_PRESET);
  if (options.folder) form.append("folder", options.folder);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`);

    options.signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) options.onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onload = () => {
      try {
        const body = JSON.parse(xhr.responseText) as CloudinaryResponse;
        if (xhr.status >= 200 && xhr.status < 300 && body.secure_url) resolve(body as CloudinaryResponse & { secure_url: string });
        else reject(new Error(body.error?.message || "Upload failed"));
      } catch {
        reject(new Error("Upload failed"));
      }
    };
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    xhr.onerror = () => reject(new Error("Upload failed. Check your connection."));
    xhr.send(form);
  });
}

/** Uploads an image or video for posts and stories. */
export async function uploadMedia(
  file: File,
  options: { folder?: string; onProgress?: (percent: number) => void } = {}
): Promise<UploadedMedia> {
  const kind = getMediaKind(file);
  if (!kind) throw new Error("Unsupported file type");
  const body = await sendToCloudinary(file, kind, options);
  return { url: body.secure_url, mediaType: kind, duration: body.duration };
}

/** Uploads any chat attachment: images, videos, audio and documents. */
export async function uploadAttachment(
  file: File,
  options: { folder?: string; onProgress?: (percent: number) => void; signal?: AbortSignal } = {}
): Promise<UploadedFile> {
  const kind = getFileKind(file);
  // Audio is stored as "video" on Cloudinary (so it streams); documents as raw files.
  const resourceType = kind === "image" ? "image" : kind === "file" ? "raw" : "video";
  const body = await sendToCloudinary(file, resourceType, options);
  return {
    url: body.secure_url,
    kind,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || "application/octet-stream",
    duration: body.duration,
  };
}
