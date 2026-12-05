import { toast } from "react-hot-toast";
import { Trash2 } from "lucide-react";

const TOAST_STYLE = {
  padding: "16px",
  borderRadius: "12px",
  boxShadow: "0 10px 40px -10px rgba(0,0,0,0.25)",
  maxWidth: "none",
  background: "var(--background)",
  color: "var(--foreground)",
  border: "1px solid var(--border)",
};

/** In-app Delete / Cancel toast instead of a native confirm(); runs onConfirm on Delete. */
export function confirmDeletePost(onConfirm: () => void) {
  toast(
    (t) => (
      <div className="flex gap-3 w-[340px] max-w-full">
        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
          <Trash2 className="w-5 h-5 text-destructive" />
        </div>
        <div className="flex-grow min-w-0">
          <p className="text-sm font-semibold text-foreground">Delete this post?</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            This action can't be undone. The post will be permanently removed.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <button
              type="button"
              onClick={() => toast.dismiss(t.id)}
              className="px-4 py-2 text-sm font-medium rounded-md border border-border text-foreground hover:bg-accent transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                toast.dismiss(t.id);
                onConfirm();
              }}
              className="px-4 py-2 text-sm font-medium rounded-md bg-destructive text-white hover:bg-destructive/90 transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    ),
    { duration: 8000, style: TOAST_STYLE }
  );
}
