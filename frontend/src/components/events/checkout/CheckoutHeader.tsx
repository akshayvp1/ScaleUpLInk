import { ArrowLeft } from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import { CheckoutSteps } from "../CheckoutSteps";

interface CheckoutHeaderProps {
  eventTitle: string;
  activeStep: number;
  holdSecondsLeft: number;
  holdDisplay: string;
  onBack: () => void;
}

/** Back button, title, step indicator and the seat-hold countdown. */
export function CheckoutHeader({ eventTitle, activeStep, holdSecondsLeft, holdDisplay, onBack }: CheckoutHeaderProps) {
  return (
    <div className="mb-8">
      <div className="mb-6 flex items-center gap-2">
        <Button
          onClick={onBack}
          variant="ghost"
          className="group -ml-2 text-muted-foreground hover:bg-primary/10 hover:text-primary"
        >
          <ArrowLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground [font-family:var(--font-display)] md:text-3xl">
            Secure Checkout
          </h1>
          <p className="text-sm text-muted-foreground">Complete your purchase for {eventTitle}</p>
        </div>
      </div>

      <CheckoutSteps activeStep={activeStep} />

      <div className="mb-4 flex justify-center">
        <Badge
          className={cn(
            "text-xs font-medium",
            holdSecondsLeft <= 60
              ? "border-destructive/20 bg-destructive/10 text-destructive"
              : "border-warning/20 bg-warning/10 text-warning",
          )}
        >
          Seats held for {holdDisplay}
        </Badge>
      </div>
    </div>
  );
}

export default CheckoutHeader;
