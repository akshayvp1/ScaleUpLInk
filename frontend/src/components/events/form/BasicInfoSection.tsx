import { Controller } from "react-hook-form";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Textarea } from "../../ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../ui/select";
import AiWriteButton from "../../ai/AiWriteButton";
import aiService from "../../../services/ai/aiService";
import { FieldError, SectionHeading } from "./FormBits";
import { EVENT_TYPES, INVALID_CLASS, type EventFormApi } from "./eventFormTypes";

const notBlank = (label: string) => (value: string) => value.trim().length > 0 || `${label} cannot be only spaces`;

/** Title, type, description (with the AI writer) and visibility. */
export function BasicInfoSection({ form }: { form: EventFormApi }) {
  const { register, control, getValues, setValue, formState: { errors } } = form;

  return (
    <div className="space-y-4">
      <SectionHeading title="Basic information" />
      <div className="grid gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="eventTitle">Event title</Label>
          <Input
            id="eventTitle"
            {...register("eventTitle", {
              required: "Event title is required",
              pattern: {
                value: /^[A-Z][a-zA-Z\s]*$/,
                message: "Must start with a capital letter and contain valid characters",
              },
              validate: notBlank("Event title"),
            })}
            placeholder="Enter event title"
            className={errors.eventTitle ? INVALID_CLASS : ""}
          />
          <FieldError error={errors.eventTitle} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="eventType">Event type</Label>
          <Controller
            name="eventType"
            control={control}
            rules={{ required: "Event type is required" }}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger id="eventType" className={errors.eventType ? INVALID_CLASS : ""}>
                  <SelectValue placeholder="Select event type" />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError error={errors.eventType} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="eventDescription">Description</Label>
            <AiWriteButton
              feature="eventWriter"
              title="Write the event description"
              description="Uses your title, type and city. Add notes for anything specific."
              promptLabel="Notes (optional)"
              promptPlaceholder="e.g. Speakers from top VCs, networking dinner after the talks"
              requirePrompt={false}
              generate={({ prompt }) => {
                const values = getValues();
                if (!values.eventTitle?.trim()) return Promise.reject(new Error("Add an event title first."));
                return aiService.writeEventDescription({
                  title: values.eventTitle,
                  type: values.eventType,
                  city: values.city,
                  notes: prompt,
                });
              }}
              onApply={(text) => setValue("eventDescription", text, { shouldValidate: true, shouldDirty: true })}
            />
          </div>
          <Textarea
            id="eventDescription"
            {...register("eventDescription", { required: "Description is required", validate: notBlank("Description") })}
            placeholder="Describe your event"
            className={`min-h-32 ${errors.eventDescription ? INVALID_CLASS : ""}`}
          />
          <FieldError error={errors.eventDescription} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="eventVisibility">Event visibility</Label>
          <Controller
            name="eventVisibility"
            control={control}
            rules={{ required: "Event visibility is required" }}
            render={({ field }) => (
              <Select onValueChange={field.onChange} value={field.value}>
                <SelectTrigger id="eventVisibility" className={errors.eventVisibility ? INVALID_CLASS : ""}>
                  <SelectValue placeholder="Select visibility" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Public">Public</SelectItem>
                  <SelectItem value="Private">Private</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
          <FieldError error={errors.eventVisibility} />
        </div>
      </div>
    </div>
  );
}

export default BasicInfoSection;
