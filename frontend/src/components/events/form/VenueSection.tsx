import { Input } from "../../ui/input";
import { Label } from "../../ui/label";
import { FieldError, SectionHeading } from "./FormBits";
import { INVALID_CLASS, type EventFormApi } from "./eventFormTypes";

/** Venue name, street address and city. */
export function VenueSection({ form }: { form: EventFormApi }) {
  const { register, formState: { errors } } = form;

  return (
    <div className="space-y-4">
      <SectionHeading title="Venue details" />
      <div className="grid gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="venueName">Venue name</Label>
          <Input
            id="venueName"
            {...register("venueName", {
              required: "Venue name is required",
              validate: (value) => value.trim().length > 0 || "Venue name cannot be only spaces",
            })}
            placeholder="Enter venue name"
            className={errors.venueName ? INVALID_CLASS : ""}
          />
          <FieldError error={errors.venueName} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="venueAddress">Address</Label>
          <Input
            id="venueAddress"
            {...register("venueAddress", {
              validate: (value) => !value || value.trim().length > 0 || "Address cannot be only spaces",
            })}
            placeholder="Enter street address"
            className={errors.venueAddress ? INVALID_CLASS : ""}
          />
          <FieldError error={errors.venueAddress} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="city">City</Label>
          <Input
            id="city"
            {...register("city", {
              required: "City is required",
              validate: (value) => value.trim().length > 0 || "City cannot be only spaces",
            })}
            placeholder="City"
            className={errors.city ? INVALID_CLASS : ""}
          />
          <FieldError error={errors.city} />
        </div>
      </div>
    </div>
  );
}

export default VenueSection;
