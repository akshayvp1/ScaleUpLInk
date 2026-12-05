import { Loader2, X } from "lucide-react";
import { formatFileSize } from "../../../lib/media";
import type { PendingUpload } from "./useAttachmentUploads";

/** In-flight uploads with a progress bar and a cancel button each. */
export function UploadProgressList({ uploads }: { uploads: PendingUpload[] }) {
  if (uploads.length === 0) return null;

  return (
    <ul className="mb-2 space-y-1.5">
      {uploads.map((item) => (
        <li key={item.id} className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2">
          <Loader2 className="size-4 shrink-0 animate-spin text-primary" />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-2 text-xs">
              <span className="truncate font-medium">{item.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {item.progress}% · {formatFileSize(item.size)}
              </span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-background">
              <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${item.progress}%` }} />
            </div>
          </div>
          <button
            type="button"
            className="rounded-full p-1 text-muted-foreground hover:bg-background hover:text-foreground"
            aria-label={`Cancel upload of ${item.name}`}
            onClick={() => item.controller.abort()}
          >
            <X className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}
