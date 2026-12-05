import { useEffect, useState } from "react";
import { AtSign, CheckCircle2, Loader2, XCircle } from "lucide-react";

import { Input } from "../ui/input";
import { searchService } from "../../services/search/searchService";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { cn } from "../../lib/utils";

interface UsernameFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** The user's current handle; it's always "available" to them. */
  current?: string;
  /** Reports whether the typed value can be saved. */
  onValidityChange?: (valid: boolean) => void;
  id?: string;
}

type Status = "idle" | "checking" | "available" | "taken" | "error";

/** Username input with Instagram-style live availability checking. */
export function UsernameField({ value, onChange, current, onValidityChange, id = "username" }: UsernameFieldProps) {
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const debounced = useDebouncedValue(value, 400);

  useEffect(() => {
    const username = debounced.trim().toLowerCase();
    if (!username || username === current) {
      setStatus("idle");
      setMessage("");
      onValidityChange?.(Boolean(username));
      return;
    }
    const controller = new AbortController();
    setStatus("checking");
    searchService
      .checkUsername(username, controller.signal)
      .then((result) => {
        setStatus(result.available ? "available" : "taken");
        setMessage(result.available ? "Username is available" : result.reason ?? "Not available");
        onValidityChange?.(result.available);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setStatus("error");
        setMessage("Couldn't check this username right now");
        onValidityChange?.(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, current]);

  // Typing invalidates the last result until the next check completes.
  useEffect(() => {
    if (value.trim().toLowerCase() !== debounced.trim().toLowerCase() && value.trim().toLowerCase() !== current) {
      onValidityChange?.(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <AtSign className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value.toLowerCase().replace(/[^a-z0-9._]/g, "").slice(0, 30))}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="pl-9 pr-9"
          aria-describedby={`${id}-status`}
          aria-invalid={status === "taken"}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2">
          {status === "checking" && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          {status === "available" && <CheckCircle2 className="size-4 text-emerald-600" />}
          {(status === "taken" || status === "error") && <XCircle className="size-4 text-destructive" />}
        </span>
      </div>
      <p
        id={`${id}-status`}
        className={cn("text-xs", status === "available" ? "text-emerald-600" : status === "taken" || status === "error" ? "text-destructive" : "text-muted-foreground")}
      >
        {message || "Letters, numbers, dots and underscores. This is how people find you in search."}
      </p>
    </div>
  );
}

export default UsernameField;
