import type { UseFormReturn } from "react-hook-form";

import { Input } from "../../ui/input";
import { FormField } from "../../auth/FormField";
import { PasswordInput } from "../../auth/PasswordInput";
import { PasswordRules } from "../../auth/PasswordRules";
import { isStrongPassword } from "../../../lib/passwordRules";
import { isValidEmail, isValidMobile, isValidName } from "../../../utils/authValidation";
import type { SignUpFormValues } from "./useSignUpForm";

const PASSWORD_MESSAGE = "Password must be 8-16 characters with upper, lower, number and symbol";

/** Step 1: personal details and password. */
export function AccountFields({ form }: { form: UseFormReturn<SignUpFormValues> }) {
  const {
    register,
    watch,
    formState: { errors },
  } = form;
  const password = watch("password") ?? "";

  return (
    <>
      <FormField id="name" label="Full name" required error={errors.name?.message}>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          placeholder="Jane Doe"
          {...register("name", {
            required: "Please enter your name",
            validate: (value) => isValidName(value) || "Use 2-80 letters, spaces, hyphens, apostrophes or periods",
          })}
          aria-invalid={Boolean(errors.name)}
        />
      </FormField>

      <FormField id="email" label="Email address" required error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          {...register("email", {
            required: "Please enter your email",
            validate: (value) => isValidEmail(value) || "Enter a valid email address",
          })}
          aria-invalid={Boolean(errors.email)}
        />
      </FormField>

      <FormField id="contactNumber" label="Contact number" required error={errors.contactNumber?.message}>
        <Input
          id="contactNumber"
          type="tel"
          autoComplete="tel"
          placeholder="9876543210"
          {...register("contactNumber", {
            required: "Please enter your contact number",
            validate: (value) => isValidMobile(value) || "Use a valid 10-digit mobile number starting with 6-9",
          })}
          aria-invalid={Boolean(errors.contactNumber)}
        />
      </FormField>

      <FormField id="password" label="Password" required error={errors.password?.message}>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          placeholder="Create a password"
          {...register("password", {
            required: "Please enter a password",
            validate: (value) => isStrongPassword(value) || PASSWORD_MESSAGE,
          })}
          aria-invalid={Boolean(errors.password)}
        />
        <PasswordRules value={password} />
      </FormField>

      <FormField id="confirmPassword" label="Confirm password" required error={errors.confirmPassword?.message}>
        <PasswordInput
          id="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          {...register("confirmPassword", {
            required: "Please confirm your password",
            validate: (value) => value === watch("password") || "Passwords do not match",
          })}
          aria-invalid={Boolean(errors.confirmPassword)}
        />
      </FormField>
    </>
  );
}
