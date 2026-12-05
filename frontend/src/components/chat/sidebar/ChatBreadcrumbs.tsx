import { Home } from "lucide-react";
import { useNavigate } from "react-router-dom";

/** Home / Messages breadcrumb shown above the chat list and the conversation. */
export function ChatBreadcrumbs({ onMessages }: { onMessages: () => void }) {
  const navigate = useNavigate();

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
      <button
        type="button"
        onClick={() => navigate("/home")}
        className="inline-flex shrink-0 items-center gap-1 rounded px-1 py-0.5 transition-colors hover:bg-muted hover:text-foreground"
      >
        <Home className="h-3.5 w-3.5" />
        Home
      </button>
      <span aria-hidden="true">/</span>
      <button
        type="button"
        onClick={onMessages}
        className="shrink-0 rounded px-1 py-0.5 font-semibold text-foreground transition-colors hover:bg-muted"
      >
        Messages
      </button>
    </nav>
  );
}
