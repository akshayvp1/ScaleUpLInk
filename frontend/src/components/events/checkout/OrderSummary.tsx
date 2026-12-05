import { Armchair, CheckCircle2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card";
import type { Seat } from "../../../services/seat/seatServics";
import { PriceSummary } from "../PriceSummary";
import { formatRupees } from "../money";

interface OrderSummaryProps {
  seats: Seat[];
  subtotal: number;
  serviceFee: number;
  total: number;
}

/** Sticky summary of the selected seats and the amount due. */
export function OrderSummary({ seats, subtotal, serviceFee, total }: OrderSummaryProps) {
  return (
    <Card className="sticky top-6 overflow-hidden border-border/70 shadow-soft">
      <div className="h-1 w-full bg-primary" />
      <CardHeader className="border-b border-border bg-muted/50 p-4">
        <CardTitle className="flex items-center text-lg font-semibold text-foreground">
          <CheckCircle2 className="mr-2 h-5 w-5 text-primary" />
          Order Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="p-5">
        <div className="space-y-3">
          {seats.map((seat) => (
            <div key={seat.seatLabel} className="flex items-center justify-between border-b border-border py-2.5 last:border-0">
              <div className="flex items-start gap-3">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Armchair className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <div className="font-semibold text-foreground">Seat {seat.seatLabel}</div>
                  <div className="text-sm text-muted-foreground">{seat.category}</div>
                </div>
              </div>
              <span className="font-semibold text-foreground">{formatRupees(seat.price)}</span>
            </div>
          ))}
        </div>

        <PriceSummary
          className="mt-4 space-y-3"
          lines={[
            { label: "Subtotal", amount: subtotal },
            { label: "Service Fee", amount: serviceFee },
          ]}
          total={total}
        />
      </CardContent>
    </Card>
  );
}

export default OrderSummary;
