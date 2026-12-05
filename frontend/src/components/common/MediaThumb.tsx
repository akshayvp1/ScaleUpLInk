import { Play } from "lucide-react";

import { cn } from "../../lib/utils";

const VIDEO_URL = /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i;

export const isVideoMedia = (url: string, type?: string) =>
  type === "video" || (type !== "image" && (VIDEO_URL.test(url) || url.includes("/video/upload/")));

interface MediaThumbProps {
  url: string;
  type?: "image" | "video" | "none";
  alt?: string;
  className?: string;
  /** Full player with controls (detail view) instead of a muted thumbnail. */
  controls?: boolean;
}

/** Image or video preview, picked from the media type or the URL. */
export function MediaThumb({ url, type, alt = "", className, controls = false }: MediaThumbProps) {
  if (isVideoMedia(url, type)) {
    return controls ? (
      <video src={url} controls playsInline preload="metadata" className={className} />
    ) : (
      <div className={cn("relative", className)}>
        <video src={url} muted playsInline preload="metadata" className="size-full object-cover" />
        <span className="absolute right-2 top-2 rounded-full bg-black/60 p-1.5 text-white">
          <Play className="size-3.5 fill-current" />
        </span>
      </div>
    );
  }
  return <img src={url} alt={alt} loading="lazy" className={className} />;
}

export default MediaThumb;
