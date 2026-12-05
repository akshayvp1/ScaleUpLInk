import { PlusCircle } from "lucide-react";
import { Button } from "../../ui/button";
import { TicketEditorRow } from "../TicketEditorRow";
import { SectionHeading } from "./FormBits";
import { newTicket, type EventFormApi } from "./eventFormTypes";

/** List of ticket types with add/remove controls. */
export function TicketsSection({ form }: { form: EventFormApi }) {
  const tickets = form.watch("tickets");

  const addTicketType = () => {
    const nextId = tickets.length > 0 ? Math.max(...tickets.map((t) => t.id)) + 1 : 1;
    form.setValue("tickets", [...tickets, newTicket(nextId)]);
  };

  const removeTicketType = (id: number) => {
    form.setValue("tickets", tickets.filter((ticket) => ticket.id !== id));
  };

  return (
    <div className="space-y-4">
      <SectionHeading
        title="Ticket details"
        action={
          <Button type="button" variant="outline" size="sm" onClick={addTicketType}>
            <PlusCircle className="mr-2 h-4 w-4" />
            Add ticket type
          </Button>
        }
      />
      <div className="space-y-3">
        {tickets.map((ticket, index) => (
          <TicketEditorRow
            key={ticket.id}
            form={form}
            ticket={ticket}
            index={index}
            onRemove={tickets.length > 1 ? removeTicketType : undefined}
          />
        ))}
      </div>
    </div>
  );
}

export default TicketsSection;
