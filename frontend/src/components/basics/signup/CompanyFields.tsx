import type { UseFormReturn } from "react-hook-form";

import { Input } from "../../ui/input";
import { FormField } from "../../auth/FormField";
import { isValidBusinessRegNumber, isValidCompanyName, isValidFoundingYear } from "../../../utils/authValidation";
import type { SignUpFormValues } from "./useSignUpForm";

/** Step 2 (investors only): company details. */
export function CompanyFields({ form }: { form: UseFormReturn<SignUpFormValues> }) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <>
      <FormField id="companyName" label="Company name" required error={errors.companyName?.message}>
        <Input
          id="companyName"
          type="text"
          autoComplete="organization"
          placeholder="Acme Ventures"
          {...register("companyName", {
            required: "Please enter company name",
            validate: (value) =>
              isValidCompanyName(value) || "Use 2-80 letters, digits, spaces, &, hyphens, apostrophes or periods",
          })}
          aria-invalid={Boolean(errors.companyName)}
        />
      </FormField>

      <FormField id="companyFounded" label="Year founded" required error={errors.companyFounded?.message}>
        <Input
          id="companyFounded"
          type="text"
          inputMode="numeric"
          placeholder="2018"
          {...register("companyFounded", {
            required: "Please enter founding year",
            validate: (value) => isValidFoundingYear(value) || "Enter a 4-digit year between 1900 and this year",
          })}
          aria-invalid={Boolean(errors.companyFounded)}
        />
      </FormField>

      <FormField
        id="businessRegNumber"
        label="Business registration number"
        required
        error={errors.businessRegNumber?.message}
      >
        <Input
          id="businessRegNumber"
          type="text"
          placeholder="12345"
          {...register("businessRegNumber", {
            required: "Please enter registration number",
            validate: (value) => isValidBusinessRegNumber(value) || "Use 5-12 digits only",
          })}
          aria-invalid={Boolean(errors.businessRegNumber)}
        />
      </FormField>
    </>
  );
}
