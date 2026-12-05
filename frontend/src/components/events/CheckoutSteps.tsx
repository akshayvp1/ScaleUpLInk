import { cn } from "../../lib/utils";

interface CheckoutStepProps {
  title: string;
  number: number;
  active: boolean;
}

export const CheckoutStep = ({ title, number, active }: CheckoutStepProps) => (
  <div className="flex flex-col items-center">
    <div
      className={cn(
        "mb-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ring-4 ring-background",
        active ? "bg-primary text-white" : "bg-muted text-muted-foreground",
      )}
    >
      {number}
    </div>
    <span className={cn("text-xs font-medium", active ? "text-primary" : "text-muted-foreground")}>{title}</span>
  </div>
);

const DEFAULT_STEPS = ["Seats", "Payment", "Confirmation"];

interface CheckoutStepsProps {
  /** 1-based index of the current step. */
  activeStep: number;
  steps?: string[];
}

/** Numbered progress indicator with a filled bar up to the active step. */
export function CheckoutSteps({ activeStep, steps = DEFAULT_STEPS }: CheckoutStepsProps) {
  return (
    <div className="relative mb-4 flex items-center justify-center">
      <div className="absolute top-3 z-0 h-0.5 w-2/3 bg-muted" />
      <div
        className="absolute top-3 z-10 h-0.5 bg-primary"
        style={{ width: `${(100 / steps.length) * activeStep}%` }}
      />
      <div className="z-20 grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((title, index) => (
          <CheckoutStep key={title} title={title} number={index + 1} active={activeStep >= index + 1} />
        ))}
      </div>
    </div>
  );
}

export default CheckoutSteps;
