import { useState } from "react";
import { Download } from "lucide-react";
import { downloadAttachment, getAttachmentName } from "../../../utils/fileAttachment";
import { Caption } from "./Caption";
import { ImageLightbox } from "./ImageLightbox";

interface ImageMessageProps {
  fileUrl: string;
  fileName?: string;
  text?: string;
}

/** Inline photo that opens full screen, with a download link and optional caption. */
export function ImageMessage({ fileUrl, fileName, text }: ImageMessageProps) {
  const [lightbox, setLightbox] = useState(false);
  const imageName = getAttachmentName(fileName, "Shared image");

  return (
    <div className="space-y-1.5">
      <button type="button" onClick={() => setLightbox(true)} className="block overflow-hidden rounded-lg" aria-label={`Open ${imageName}`}>
        <img src={fileUrl} alt={imageName} loading="lazy" className="max-h-72 w-auto max-w-full object-cover" />
      </button>
      {lightbox && <ImageLightbox src={fileUrl} name={imageName} onClose={() => setLightbox(false)} />}
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-[11px] opacity-80">{imageName}</p>
        <button
          type="button"
          onClick={() => downloadAttachment(fileUrl, imageName)}
          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium opacity-80 transition-opacity hover:opacity-100"
          aria-label={`Download ${imageName}`}
        >
          <Download className="h-3 w-3" />
          Download
        </button>
      </div>
      <Caption text={text} />
    </div>
  );
}
