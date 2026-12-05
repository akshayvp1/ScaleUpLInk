import type { HTMLAttributes, HTMLInputTypeAttribute } from "react";
import type { RegisterOptions } from "react-hook-form";

export interface InvestorRegistrationForm {
  name: string;
  email: string;
  companyName: string;
  companyFounded: string;
  businessRegNumber: string;
  contactNumber: string;
}

type FieldName = "companyName" | "companyFounded" | "businessRegNumber" | "contactNumber";

export interface InvestorFieldConfig {
  name: FieldName;
  label: string;
  type: HTMLInputTypeAttribute;
  placeholder: string;
  autoComplete?: string;
  inputMode?: HTMLAttributes<HTMLInputElement>["inputMode"];
  rules: RegisterOptions<InvestorRegistrationForm, FieldName>;
}

/** The firm details collected on the investor registration form, in display order. */
export const INVESTOR_FIELDS: InvestorFieldConfig[] = [
  {
    name: "companyName",
    label: "Company name",
    type: "text",
    autoComplete: "organization",
    placeholder: "Acme Ventures",
    rules: {
      required: "Company name is required",
      minLength: { value: 5, message: "Company name must be at least 5 characters" },
      pattern: { value: /^[a-zA-Z0-9\s]+$/, message: "Company name must contain only letters, numbers and spaces" },
    },
  },
  {
    name: "companyFounded",
    label: "Year founded",
    type: "text",
    inputMode: "numeric",
    placeholder: "2018",
    rules: {
      required: "Founding year is required",
      pattern: { value: /^(19[0-9][0-9]|20[0-1][0-9]|202[0-5])$/, message: "Year must be between 1900-2025 with 4 digits" },
    },
  },
  {
    name: "businessRegNumber",
    label: "Business registration number",
    type: "text",
    placeholder: "12345",
    rules: {
      required: "Business registration number is required",
      minLength: { value: 5, message: "Registration number must be at least 5 characters" },
      maxLength: { value: 15, message: "Registration number must be at most 15 characters" },
      pattern: { value: /^\S+$/, message: "Registration number cannot contain spaces" },
    },
  },
  {
    name: "contactNumber",
    label: "Contact number",
    type: "tel",
    autoComplete: "tel",
    placeholder: "9876543210",
    rules: {
      required: "Contact number is required",
      pattern: { value: /^[0-9]{10,15}$/, message: "Please enter a valid contact number (10-15 digits)" },
    },
  },
];
