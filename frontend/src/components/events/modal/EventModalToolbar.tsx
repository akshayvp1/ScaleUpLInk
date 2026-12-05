import { useState } from "react";
import toast from "react-hot-toast";
import { Heart, Send, Share2 } from "lucide-react";
import { Button } from "../../ui/button";
import { eventShareLink, type EventModalEvent } from "./eventModalUtils";

export type EventModalTab = "details" | "seats";

interface EventModalToolbarProps {
  event: EventModalEvent;
  activeTab: EventModalTab;
  onTabChange: (tab: EventModalTab) => void;
  bookingBlocked: boolean;
  onSendToChat: () => void;
}

const tabClass = (active: boolean) =>
  `rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
    active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  }`;

const ACTION_CLASS = "rounded-full border-border hover:bg-muted text-muted-foreground";

/** Details/seats tabs plus the share, send-to-chat and save actions. */
export function EventModalToolbar({ event, activeTab, onTabChange, bookingBlocked, onSendToChat }: EventModalToolbarProps) {
  const [isLiked, setIsLiked] = useState(false);

  const handleShare = () => {
    const url = eventShareLink(event);
    if (navigator.share) {
      navigator
        .share({ title: event.eventTitle, text: `Check out ${event.eventTitle} on ScaleUp Link`, url })
        .catch(() => {
          /* user cancelled share sheet, no-op */
        });
    } else if (navigator.clipboard) {
      navigator.clipboard
        .writeText(url)
        .then(() => toast.success("Event link copied to clipboard!"))
        .catch(() => toast.error("Couldn't copy the link"));
    }
  };

  const handleSave = () => {
    toast.success(isLiked ? "Removed from favorites" : "Added to favorites");
    setIsLiked((prev) => !prev);
  };

  return (
    <>
      <div className="border-b border-border">
        <div className="flex gap-1 p-2">
          <button className={tabClass(activeTab === "details")} onClick={() => onTabChange("details")}>
            Event Details
          </button>
          <button className={tabClass(activeTab === "seats")} onClick={() => onTabChange("seats")}>
            {bookingBlocked ? "Tickets" : "Select Seats"}
          </button>
        </div>
      </div>

      <div className="flex justify-end gap-2 border-b border-border bg-muted/20 p-4">
        <Button variant="outline" size="sm" className={ACTION_CLASS} onClick={handleShare}>
          <Share2 className="mr-1.5 h-4 w-4" />
          Share
        </Button>
        <Button variant="outline" size="sm" className={ACTION_CLASS} onClick={onSendToChat}>
          <Send className="mr-1.5 h-4 w-4" />
          Send
        </Button>
        <Button
          variant="outline"
          size="sm"
          className={`rounded-full hover:bg-muted ${
            isLiked ? "border-destructive/20 text-destructive" : "border-border text-muted-foreground"
          }`}
          onClick={handleSave}
        >
          <Heart className={`mr-1.5 h-4 w-4 ${isLiked ? "fill-destructive text-destructive" : ""}`} />
          {isLiked ? "Saved" : "Save"}
        </Button>
      </div>
    </>
  );
}

export default EventModalToolbar;
