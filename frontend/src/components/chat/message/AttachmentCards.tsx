import { Download, ExternalLink, FileText } from "lucide-react";
import { downloadAttachment, getAttachmentName, getFileTypeLabel, openAttachment } from "../../../utils/fileAttachment";
import { Caption } from "./Caption";
import { cardTone, formatSize, iconButtonTone, mutedText } from "./messageFormat";

interface AttachmentCardProps {
  fileUrl: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  text?: string;
  isMe: boolean;
}

const metaLine = (mimeType: string | undefined, name: string, size?: number) =>
  [getFileTypeLabel(mimeType, name), formatSize(size)].filter(Boolean).join(" · ");

/** Inline video player with its name, type, size and a download button. */
export function VideoCard({ fileUrl, fileName, fileSize, mimeType, text, isMe }: AttachmentCardProps) {
  const videoName = getAttachmentName(fileName, "Shared video");

  return (
    <div className="space-y-1.5">
      <video
        src={fileUrl}
        controls
        playsInline
        preload="metadata"
        className="max-h-72 w-full max-w-[300px] rounded-lg bg-black object-contain"
        aria-label={videoName}
      />
      <div className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 ${cardTone(isMe)}`}>
        <span className="min-w-0">
          <span className="block truncate text-xs font-medium">{videoName}</span>
          <span className={`block text-[11px] ${mutedText(isMe)}`}>{metaLine(mimeType, videoName, fileSize)}</span>
        </span>
        <button
          type="button"
          onClick={() => downloadAttachment(fileUrl, videoName)}
          className={`inline-flex shrink-0 items-center gap-1 rounded-md p-1.5 text-[11px] font-medium transition-colors ${iconButtonTone(isMe)}`}
          aria-label={`Download ${videoName}`}
          title="Download"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
      </div>
      <Caption text={text} />
    </div>
  );
}

/** Document card with open and download buttons. */
export function FileCard({ fileUrl, fileName, fileSize, mimeType, text, isMe }: AttachmentCardProps) {
  const name = getAttachmentName(fileName, "Shared file");

  return (
    <div className="space-y-1.5">
      <div className={`flex items-center gap-2.5 rounded-lg border p-2.5 ${cardTone(isMe)}`}>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isMe ? "bg-white/20" : "bg-primary/10 text-primary"}`}
        >
          <FileText className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{name}</span>
          <span className={`block text-[11px] ${mutedText(isMe)}`}>{metaLine(mimeType, name, fileSize)}</span>
        </span>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => openAttachment(fileUrl, name)}
            className={`rounded-md p-1.5 transition-colors ${iconButtonTone(isMe)}`}
            aria-label={`Open ${name}`}
            title="Open"
          >
            <ExternalLink className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => downloadAttachment(fileUrl, name)}
            className={`rounded-md p-1.5 transition-colors ${iconButtonTone(isMe)}`}
            aria-label={`Download ${name}`}
            title="Download"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>
      <Caption text={text} />
    </div>
  );
}
