import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Loader2, RotateCcw, Send, Sparkles } from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";
import { Button } from "../ui/button";
import aiService, { type AssistantTurn } from "../../services/ai/aiService";
import { useAiFeature } from "../../hooks/useAiFeature";
import { usePlatformSettings } from "../../context/PlatformSettingsContext";
import { getErrorMessage } from "../../lib/apiError";
import { cn } from "../../lib/utils";

const STORAGE_KEY = "scaleup:ai-assistant";
const STARTERS = [
  "Help me write a pitch for my startup",
  "What should investors see in my profile?",
  "How do I prepare for a seed round?",
  "Suggest an event idea for founders",
];

function loadHistory(): AssistantTurn[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as AssistantTurn[]) : [];
    return Array.isArray(parsed) ? parsed.slice(-30) : [];
  } catch {
    return [];
  }
}

/** Floating AI assistant available on every member page (hidden where it would cover a composer). */
export default function AiAssistant() {
  const enabled = useAiFeature("assistant");
  const { settings } = usePlatformSettings();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantTurn[]>(loadHistory);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-30)));
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending]);

  if (!enabled) return null;
  const hideLauncher = location.pathname.startsWith("/chat");

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || pending) return;
    const next: AssistantTurn[] = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setError(null);
    setPending(true);
    try {
      const reply = await aiService.ask(next);
      setMessages((list) => [...list, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(getErrorMessage(err, "The assistant couldn't answer. Please try again."));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      {!hideLauncher && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-20 right-4 z-40 flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-primary text-white shadow-float transition-transform hover:scale-105 md:bottom-6 md:right-6 md:size-14"
          aria-label="Open AI assistant"
        >
          <Sparkles className="size-5 md:size-6" />
        </button>
      )}

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b border-border px-4 py-3 text-left">
            <div className="flex items-center justify-between gap-2 pr-8">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-primary text-white">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <SheetTitle className="text-base">{settings.general.siteName} AI</SheetTitle>
                  <SheetDescription className="text-xs">Fundraising, pitching and platform help</SheetDescription>
                </div>
              </div>
              {messages.length > 0 && (
                <Button variant="ghost" size="icon" onClick={() => setMessages([])} aria-label="Start a new conversation" title="New conversation">
                  <RotateCcw className="size-4" />
                </Button>
              )}
            </div>
          </SheetHeader>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="space-y-4 pt-6 text-center">
                <p className="text-sm text-muted-foreground">Ask anything. Here are a few ideas:</p>
                <div className="flex flex-col gap-2">
                  {STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void send(starter)}
                      className="rounded-xl border border-border px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => (
                <div key={index} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere]",
                      message.role === "user" ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted"
                    )}
                  >
                    {message.content}
                  </div>
                </div>
              ))
            )}
            {pending && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm bg-muted px-3.5 py-2.5 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Thinking…
                </div>
              </div>
            )}
            {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
            <div ref={endRef} />
          </div>

          <form
            className="flex items-end gap-2 border-t border-border p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
            }}
          >
            <textarea
              rows={1}
              value={input}
              maxLength={4000}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void send(input);
                }
              }}
              placeholder="Ask the assistant…"
              className="max-h-32 min-h-11 flex-1 resize-none rounded-2xl bg-muted px-4 py-3 text-base outline-none placeholder:text-muted-foreground sm:text-sm"
              aria-label="Message the assistant"
            />
            <Button type="submit" size="icon" className="size-11 shrink-0 rounded-full" disabled={!input.trim() || pending} aria-label="Send">
              <Send className="size-4" />
            </Button>
          </form>
          <p className="px-4 pb-3 text-center text-[11px] text-muted-foreground">AI can make mistakes. Check important information.</p>
        </SheetContent>
      </Sheet>
    </>
  );
}
