import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button } from "../../ui/button";
import { Card, CardContent } from "../../ui/card";
import { SpinnerIcon } from "./SpinnerIcon";

const SCREEN = "w-full max-w-4xl mx-auto p-6 flex flex-col items-center justify-center bg-background";

/** Shown when checkout is opened without any held seats in router state. */
export function NoSeatsSelected({ onBack }: { onBack: () => void }) {
  return (
    <div className={SCREEN}>
      <Card className="w-full max-w-md overflow-hidden border-border shadow-lg">
        <div className="h-2 w-full bg-primary" />
        <CardContent className="p-8">
          <div className="mb-6 flex items-center justify-center gap-2 text-primary">
            <AlertCircle className="h-8 w-8" />
            <h2 className="text-2xl font-bold">No Seats Selected</h2>
          </div>
          <p className="mb-8 text-center text-muted-foreground">
            Please go back and select at least one seat to proceed with checkout.
          </p>
          <Button
            onClick={onBack}
            className="w-full rounded-md bg-primary py-6 font-medium text-white shadow-md transition-all duration-200 hover:bg-primary/90 hover:shadow-lg"
            size="lg"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Return to Event Page
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

/** Full-page spinner while the payment is verified and seats are booked. */
export function ConfirmingBooking() {
  return (
    <div className={SCREEN}>
      <SpinnerIcon className="h-10 w-10 text-primary" />
      <p className="mt-4 text-muted-foreground">Confirming your booking...</p>
    </div>
  );
}
