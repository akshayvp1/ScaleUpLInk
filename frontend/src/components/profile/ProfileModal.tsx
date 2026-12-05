import type { ReactNode } from "react";
import { X } from "lucide-react";

import { cn } from "../../lib/utils";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Width class for the card, e.g. "max-w-md". */
  widthClassName?: string;
}

/** Fading overlay + centered card used by the profile dialogs. */
export function ProfileModal({
  isOpen,
  onClose,
  title,
  children,
  widthClassName = "max-w-md",
}: ProfileModalProps) {
  return (
    <div
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center transition-opacity duration-300",
        isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
      )}
    >
      <div className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cn(
          "relative mx-4 max-h-[90dvh] w-full overflow-y-auto rounded-2xl border border-border/70 bg-card p-5 shadow-2xl sm:p-6",
          widthClassName
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
        <h3 className="mb-6 text-xl font-semibold text-foreground [font-family:var(--font-display)]">
          {title}
        </h3>
        {children}
      </div>
    </div>
  );
}

export default ProfileModal;
