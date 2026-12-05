import { Ticket } from "lucide-react";
import { Button } from "../../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../ui/card";
import { ErrorNotice } from "./ErrorNotice";

interface FreeBookingCardProps {
  error: string | null;
  notice: string | null;
  onConfirm: () => void;
}

/** Replaces the payment form when every selected seat is free. */
export function FreeBookingCard({ error, notice, onConfirm }: FreeBookingCardProps) {
  return (
    <Card className="overflow-hidden border-border/70 shadow-soft">
      <div className="h-1 w-full bg-primary" />
      <CardHeader className="border-b border-border bg-card p-4">
        <CardTitle className="flex items-center text-lg font-semibold text-foreground">
          <Ticket className="mr-2 h-5 w-5 text-primary" />
          Free booking
        </CardTitle>
        <CardDescription className="text-sm text-muted-foreground">These seats are free. No payment is needed.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-5">
        {(error || notice) && <ErrorNotice message={(error || notice) as string} />}
        <Button size="lg" className="w-full" onClick={onConfirm} disabled={Boolean(error)}>
          Confirm free booking
        </Button>
      </CardContent>
    </Card>
  );
}

export default FreeBookingCard;
