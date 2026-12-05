import { useRef, type ChangeEvent } from "react";
import { FileText, Image as ImageIcon, Music, Share2 } from "lucide-react";
import { cn } from "../../../lib/utils";

const DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.7z,.rtf,.odt,.ods,.odp,.key,.pages,.numbers";

interface AttachMenuProps {
  open: boolean;
  onFiles: (files: FileList | null) => void;
  /** Shows the "Post" option when given. */
  onSharePost?: () => void;
}

/** Hidden file pickers plus the WhatsApp-style attachment popup (photos, documents, audio, post). */
export function AttachMenu({ open, onFiles, onSharePost }: AttachMenuProps) {
  const mediaInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFiles(event.target.files);
    event.target.value = "";
  };

  const options = [
    { label: "Photos & videos", icon: ImageIcon, tone: "bg-violet-500", onClick: () => mediaInputRef.current?.click() },
    { label: "Document", icon: FileText, tone: "bg-blue-500", onClick: () => documentInputRef.current?.click() },
    { label: "Audio", icon: Music, tone: "bg-orange-500", onClick: () => audioInputRef.current?.click() },
    ...(onSharePost ? [{ label: "Post", icon: Share2, tone: "bg-emerald-500", onClick: onSharePost }] : []),
  ];

  return (
    <>
      <input ref={mediaInputRef} type="file" multiple hidden accept="image/*,video/*" onChange={handleChange} />
      <input ref={documentInputRef} type="file" multiple hidden accept={DOCUMENT_ACCEPT} onChange={handleChange} />
      <input ref={audioInputRef} type="file" multiple hidden accept="audio/*" onChange={handleChange} />

      {open && (
        <div className="absolute bottom-full left-0 z-30 mb-2 grid grid-cols-4 gap-3 rounded-2xl border border-border bg-card p-4 shadow-float sm:gap-4">
          {options.map((option) => (
            <button
              key={option.label}
              type="button"
              onClick={option.onClick}
              className="flex w-16 flex-col items-center gap-1.5 text-center text-xs font-medium"
            >
              <span className={cn("flex size-12 items-center justify-center rounded-full text-white shadow-sm", option.tone)}>
                <option.icon className="size-5" />
              </span>
              {option.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
