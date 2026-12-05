import { useEffect } from "react";
import { Download, X } from "lucide-react";
import { downloadAttachment } from "../../../utils/fileAttachment";

interface ImageLightboxProps {
  src: string;
  name: string;
  onClose: () => void;
}

/** Full-screen image viewer. */
export function ImageLightbox({ src, name, onClose }: ImageLightboxProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-black/95" role="dialog" aria-modal="true" aria-label={name} onClick={onClose}>
      <div className="flex items-center justify-between gap-3 p-3 text-white" onClick={(event) => event.stopPropagation()}>
        <p className="min-w-0 truncate text-sm">{name}</p>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={() => downloadAttachment(src, name)} className="rounded-full p-2 hover:bg-white/10" aria-label="Download">
            <Download className="size-5" />
          </button>
          <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-white/10" aria-label="Close">
            <X className="size-5" />
          </button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-2">
        <img src={src} alt={name} className="max-h-full max-w-full object-contain" onClick={(event) => event.stopPropagation()} />
      </div>
    </div>
  );
}
