import { PhoneCall, UserRound, Video, X } from "lucide-react";

import { Button } from "../ui/button";
import ProfileLink from "../common/ProfileLink";
import type { UserList } from "../../types/chat/types";
import { useCall } from "../../context/call/callContext";
import { ContactDetails } from "./contact/ContactDetails";
import { useContactProfile } from "./contact/useContactProfile";

interface ContactInfoModalProps {
  contact: UserList;
  onClose: () => void;
}

function initials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase() || "?";
}

function formatLastSeen(lastSeen?: string | null): string {
  if (!lastSeen) return "";
  const date = new Date(lastSeen);
  if (Number.isNaN(date.getTime())) return "";
  return `Last seen ${date.toLocaleDateString([], { day: "numeric", month: "short" })}, ${date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;
}

const callButton =
  "flex h-11 w-11 flex-col items-center justify-center rounded-full bg-primary/10 text-primary transition-colors hover:bg-primary/20";

export default function ContactInfoModal({ contact, onClose }: ContactInfoModalProps) {
  const { startCall } = useCall();
  const { profile, isLoading } = useContactProfile(contact._id);

  const name = profile?.name || contact.name;
  const profileImage = profile?.profileImage || contact.profileImage;
  const profession = profile?.profession || contact.profession;
  const lastSeen = formatLastSeen(contact.lastSeen);

  const call = (callType: "audio" | "video") => {
    onClose();
    void startCall({ callType, targetUserId: contact._id });
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${name} contact info`}
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="relative">
          <div
            className="h-28 w-full"
            style={{
              background:
                "linear-gradient(135deg, color-mix(in srgb, var(--primary) 70%, transparent), color-mix(in srgb, var(--primary) 25%, transparent))",
            }}
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-full bg-black/30 p-1.5 text-white transition-colors hover:bg-black/50"
            aria-label="Close contact info"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex flex-col items-center px-6 pb-4">
            <ProfileLink userId={contact._id} name={name} onNavigate={onClose} className="-mt-12 block h-24 w-24 overflow-hidden rounded-full border-4 border-card bg-primary/10 shadow-md">
              {profileImage ? (
                <img src={profileImage} alt={name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-primary">{initials(name)}</div>
              )}
            </ProfileLink>
            <ProfileLink userId={contact._id} name={name} onNavigate={onClose} className="mt-3 text-lg font-bold text-foreground [font-family:var(--font-display)]">
              {isLoading && !name ? "Loading..." : name}
            </ProfileLink>
            {profession && <p className="text-sm text-muted-foreground">{profession}</p>}
            {lastSeen && <p className="mt-1 text-[11px] text-muted-foreground">{lastSeen}</p>}
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 border-y border-border/70 bg-muted/30 px-6 py-3">
          <button type="button" onClick={() => call("audio")} className={callButton} aria-label={`Audio call ${name}`} title="Audio call">
            <PhoneCall className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => call("video")} className={callButton} aria-label={`Video call ${name}`} title="Video call">
            <Video className="h-5 w-5" />
          </button>
          <ProfileLink userId={contact._id} name={name} onNavigate={onClose} className={`${callButton} hover:no-underline`}>
            <UserRound className="h-5 w-5" />
          </ProfileLink>
        </div>

        <ContactDetails
          email={profile?.email || contact.email}
          contactNumber={profile?.contactNumber}
          companyName={profile?.investorDetails?.companyName}
          bio={profile?.bio}
          isInvestor={profile?.role === "investor"}
          isLoading={isLoading}
        />

        <div className="border-t border-border/70 px-4 py-3">
          <p className="px-1 text-xs text-muted-foreground">
            Call, view their full profile, or continue the conversation in the chat.
          </p>
        </div>

        <div className="border-t border-border/70 px-4 py-3">
          <Button type="button" variant="ghost" className="h-9 w-full" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
