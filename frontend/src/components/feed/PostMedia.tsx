import { useState } from "react";
import { ImageOff } from "lucide-react";

interface PostMediaProps {
  url: string;
  type: "image" | "video" | "none";
  alt?: string;
}

const looksLikeVideo = (url: string) => /\.(mp4|webm|ogg|mov|m4v)(\?|$)/i.test(url) || url.includes("/video/upload/");

/** Renders a post's image or video at its natural aspect ratio (capped height). */
export function PostMedia({ url, type, alt }: PostMediaProps) {
  const [failed, setFailed] = useState(false);
  const isVideo = type === "video" || (type !== "image" && looksLikeVideo(url));

  if (failed) {
    return (
      <div className="flex h-48 items-center justify-center gap-2 bg-muted text-sm text-muted-foreground">
        <ImageOff className="size-4" /> Media unavailable
      </div>
    );
  }

  return (
    <div className="flex max-h-[min(70dvh,640px)] justify-center overflow-hidden bg-muted/60">
      {isVideo ? (
        <video
          src={url}
          controls
          playsInline
          preload="metadata"
          className="max-h-[min(70dvh,640px)] w-full bg-black object-contain"
          onError={() => setFailed(true)}
        />
      ) : (
        <img
          src={url}
          alt={alt || "Post media"}
          loading="lazy"
          decoding="async"
          className="max-h-[min(70dvh,640px)] w-full object-contain"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

export default PostMedia;
