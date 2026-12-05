import { useState } from "react";
import { Loader2, Sparkles, Wand2 } from "lucide-react";

import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../ui/dialog";
import { Textarea } from "../ui/textarea";
import { AI_TONES, type AiFeature, type AiTone } from "../../services/ai/aiService";
import { useAiFeature } from "../../hooks/useAiFeature";
import { getErrorMessage } from "../../lib/apiError";
import { cn } from "../../lib/utils";

interface AiWriteButtonProps {
  feature: AiFeature;
  /** Dialog title, e.g. "Write a post with AI". */
  title: string;
  description?: string;
  promptLabel?: string;
  promptPlaceholder?: string;
  /** Show tone chips (posts). */
  withTone?: boolean;
  /** Current text in the field; enables "Improve my draft". */
  draft?: string;
  /** Whether a prompt is required when there is no draft. */
  requirePrompt?: boolean;
  generate: (input: { prompt: string; tone: AiTone; draft?: string }) => Promise<string>;
  onApply: (text: string) => void;
  className?: string;
  label?: string;
}

/** "Write with AI" button + dialog. Renders nothing when the admin has the feature off. */
export default function AiWriteButton({
  feature,
  title,
  description,
  promptLabel = "What should it say?",
  promptPlaceholder,
  withTone = false,
  draft,
  requirePrompt = true,
  generate,
  onApply,
  className,
  label = "Write with AI",
}: AiWriteButtonProps) {
  const enabled = useAiFeature(feature);
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [tone, setTone] = useState<AiTone>("professional");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!enabled) return null;

  const hasDraft = Boolean(draft?.trim());

  const run = async (useDraft: boolean) => {
    if (!useDraft && requirePrompt && !prompt.trim()) {
      setError("Describe what you want first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      setResult(await generate({ prompt: prompt.trim(), tone, draft: useDraft ? draft : undefined }));
    } catch (err) {
      setError(getErrorMessage(err, "AI couldn't write this right now."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" className={cn("gap-1.5", className)} onClick={() => setOpen(true)}>
        <Sparkles className="size-4 text-violet-500" />
        {label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-violet-500" /> {title}
            </DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>

          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{promptLabel}</span>
              <Textarea rows={3} maxLength={1000} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder={promptPlaceholder} />
            </label>

            {withTone && (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tone">
                {AI_TONES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={tone === option}
                    onClick={() => setTone(option)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors",
                      tone === option ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted"
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => void run(false)} disabled={loading}>
                {loading ? <Loader2 className="animate-spin" /> : <Sparkles />} {result ? "Try again" : "Generate"}
              </Button>
              {hasDraft && (
                <Button type="button" variant="outline" onClick={() => void run(true)} disabled={loading}>
                  <Wand2 /> Improve my draft
                </Button>
              )}
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            {result && (
              <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-border bg-muted/50 p-3 text-sm">{result}</div>
            )}
          </div>

          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!result || loading}
              onClick={() => {
                onApply(result);
                setOpen(false);
                setResult("");
              }}
            >
              Use this
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
