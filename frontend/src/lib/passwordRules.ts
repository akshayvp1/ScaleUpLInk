/** Same rules the backend enforces (utils/authValidation PASSWORD_REGEX). */
export const PASSWORD_RULES = [
  { id: "length", label: "8–16 characters", test: (value: string) => value.length >= 8 && value.length <= 16 },
  { id: "upper", label: "An uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { id: "lower", label: "A lowercase letter", test: (value: string) => /[a-z]/.test(value) },
  { id: "number", label: "A number", test: (value: string) => /\d/.test(value) },
  { id: "symbol", label: "One of !@#$%^&*", test: (value: string) => /[!@#$%^&*]/.test(value) },
  { id: "spaces", label: "No spaces", test: (value: string) => value.length > 0 && !/\s/.test(value) },
] as const;

export const isStrongPassword = (value: string) => PASSWORD_RULES.every((rule) => rule.test(value));
