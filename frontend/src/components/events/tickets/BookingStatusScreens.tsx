import { AlertCircle } from "lucide-react";
import { Button } from "../../ui/button";
import { Card, CardContent } from "../../ui/card";

const SCREEN = "mx-auto flex w-full max-w-4xl flex-col items-center justify-center bg-background p-6 py-24";

export function BookingLoading() {
  return (
    <div className={SCREEN}>
      <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-muted border-t-primary motion-reduce:animate-none" />
      <p className="mt-4 text-muted-foreground">Loading your ticket details...</p>
    </div>
  );
}

export function BookingLoadError({ message, onHome }: { message: string | null; onHome: () => void }) {
  return (
    <div className={SCREEN}>
      <Card className="w-full max-w-md overflow-hidden rounded-2xl border-border/70 shadow-soft">
        <div className="h-1.5 w-full bg-destructive" />
        <CardContent className="flex flex-col items-center p-8">
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive ring-8 ring-destructive/5">
            <AlertCircle className="h-7 w-7" />
          </span>
          <h2 className="mb-2 text-center text-2xl font-bold [font-family:var(--font-display)]">Couldn't Load Ticket</h2>
          <p className="mb-8 text-center text-muted-foreground">{message || "We couldn't find details for this booking."}</p>
          <Button onClick={onHome} className="w-full rounded-xl py-6 font-semibold" size="lg">
            Back to Home
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
