import { Controller, type FieldErrors } from "react-hook-form";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Button } from "../../ui/button";
import { Calendar } from "../../ui/calendar";
import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../../ui/popover";
import { FieldError, SectionHeading } from "./FormBits";
import {
  INVALID_CLASS,
  startOfToday,
  validateEndingTime,
  validateStartTime,
  type EventFormApi,
  type EventFormData,
} from "./eventFormTypes";

interface DatePickerFieldProps {
  form: EventFormApi;
  name: "startDate" | "endingDate";
  label: string;
  minDate: Date;
  validate: (value: Date, values: EventFormData) => true | string;
  requiredMessage: string;
}

function DatePickerField({ form, name, label, minDate, validate, requiredMessage }: DatePickerFieldProps) {
  const errors: FieldErrors<EventFormData> = form.formState.errors;
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Controller
        name={name}
        control={form.control}
        rules={{ required: requiredMessage, validate }}
        render={({ field }) => (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={`w-full justify-start text-left font-normal ${errors[name] ? "border-destructive" : ""}`}
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                {field.value ? format(field.value, "PPP") : <span className="text-muted-foreground">Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={field.value}
                onSelect={(date) => field.onChange(date || new Date())}
                disabled={(date) => date < minDate}
              />
            </PopoverContent>
          </Popover>
        )}
      />
      <FieldError error={errors[name]} />
    </div>
  );
}

/** Start/end dates and times, with "must be in the future" checks. */
export function ScheduleSection({ form }: { form: EventFormApi }) {
  const { register, watch, formState: { errors } } = form;
  const startDate = watch("startDate");
  const today = startOfToday();

  return (
    <div className="space-y-4">
      <SectionHeading title="Schedule" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <DatePickerField
          form={form}
          name="startDate"
          label="Start date"
          minDate={today}
          requiredMessage="Start date is required"
          validate={(value) => value >= startOfToday() || "Start date must be today or later"}
        />
        <DatePickerField
          form={form}
          name="endingDate"
          label="End date"
          minDate={startDate}
          requiredMessage="End date is required"
          validate={(value, values) => value >= values.startDate || "End date must be same or after start date"}
        />

        <div className="space-y-1.5">
          <Label htmlFor="startTime">Start time</Label>
          <Input
            id="startTime"
            type="time"
            {...register("startTime", { validate: (value, values) => validateStartTime(value, values.startDate) })}
            className={errors.startTime ? INVALID_CLASS : ""}
          />
          <FieldError error={errors.startTime} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="endingTime">End time</Label>
          <Input
            id="endingTime"
            type="time"
            {...register("endingTime", { validate: (value, values) => validateEndingTime(value, values) })}
            className={errors.endingTime ? INVALID_CLASS : ""}
          />
          <FieldError error={errors.endingTime} />
        </div>
      </div>
    </div>
  );
}

export default ScheduleSection;
