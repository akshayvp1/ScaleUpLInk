import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import MediaThumb from "../../common/MediaThumb";
import type { Post } from "../../../types/post/post.types";

interface PostMediaCarouselProps {
  media?: string[];
  mediaType?: Post["mediaType"];
}

const NAV_BUTTON = "absolute p-2 rounded-full bg-black/50 text-foreground hover:bg-black/70";

/**
 * Media pane of the post detail view. Mount it with `key={post._id}` so each
 * post starts at its first image.
 */
export function PostMediaCarousel({ media = [], mediaType }: PostMediaCarouselProps) {
  const [index, setIndex] = useState(0);
  const count = media.length;
  const current = media[Math.min(index, count - 1)];

  return (
    <div className="relative flex h-56 w-full shrink-0 items-center justify-center bg-black sm:h-72 md:h-auto md:w-3/5">
      {current ? (
        <MediaThumb url={current} type={mediaType} alt="Post" controls className="max-h-full max-w-full object-contain" />
      ) : (
        <p className="text-muted-foreground">No Image Available</p>
      )}
      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous"
            onClick={() => setIndex((prev) => (prev === 0 ? count - 1 : prev - 1))}
            className={`${NAV_BUTTON} left-2`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            type="button"
            aria-label="Next"
            onClick={() => setIndex((prev) => (prev === count - 1 ? 0 : prev + 1))}
            className={`${NAV_BUTTON} right-2`}
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}
    </div>
  );
}

export default PostMediaCarousel;
