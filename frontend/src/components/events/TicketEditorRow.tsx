import { Controller } from "react-hook-form";
import { Ticket as TicketIcon, Trash2 } from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { FieldError } from "./form/FormBits";
import { INVALID_CLASS, TICKET_TYPES, type EventFormApi, type TicketFormValue } from "./form/eventFormTypes";

interface TicketEditorRowProps {
  form: EventFormApi;
  ticket: TicketFormValue;
  index: number;
  /** Omit to hide the delete button (e.g. for the last remaining ticket). */
  onRemove?: (id: number) => void;
}

/** One editable ticket type: type, price and quantity. */
export function TicketEditorRow({ form, ticket, index, onRemove }: TicketEditorRowProps) {
  const { register, control, formState: { errors } } = form;
  const rowErrors = errors.tickets?.[index];

  return (
    <div className="rounded-xl border border-border bg-muted/30 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-primary">
            <TicketIcon className="h-3.5 w-3.5" />
          </span>
          <h4 className="text-sm font-semibold text-foreground">Ticket #{index + 1}</h4>
        </div>
        {onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
            onClick={() => onRemove(ticket.id)}
            aria-label={`Remove ticket #${index + 1}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`ticketType-${ticket.id}`}>Type</Label>
          <Controller
            name={`tickets.${index}.type`}
            control={control}
            rules={{ required: "Ticket type is required" }}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger id={`ticketType-${ticket.id}`} className={rowErrors?.type ? INVALID_CLASS : "bg-background"}>
                  <SelectValue placeholder="Select ticket type" />
                </SelectTrigger>
                <SelectContent>
                  {TICKET_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError error={rowErrors?.type} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`ticketPrice-${ticket.id}`}>Price</Label>
          <Input
            id={`ticketPrice-${ticket.id}`}
            type="number"
            step="0.01"
            {...register(`tickets.${index}.price`, {
              required: "Price is required",
              min: { value: 0, message: "Price cannot be negative" },
              valueAsNumber: true,
            })}
            placeholder="0.00"
            className={`bg-background ${rowErrors?.price ? INVALID_CLASS : ""}`}
          />
          <FieldError error={rowErrors?.price} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`ticketQuantity-${ticket.id}`}>Quantity</Label>
          <Input
            id={`ticketQuantity-${ticket.id}`}
            type="number"
            {...register(`tickets.${index}.quantity`, {
              required: "Quantity is required",
              min: { value: 0, message: "Quantity cannot be negative" },
              max: { value: 100, message: "Quantity cannot exceed 100" },
              valueAsNumber: true,
            })}
            placeholder="0"
            className={`bg-background ${rowErrors?.quantity ? INVALID_CLASS : ""}`}
          />
          <FieldError error={rowErrors?.quantity} />
        </div>
      </div>
    </div>
  );
}

export default TicketEditorRow;
