import { PlanInput } from "../../repositories/platform/platformRepository";
import { PLAN_CODE_PATTERN } from "../../constants/subscription";
import { BadRequestError } from "../../utils/error";

/** Validates an admin plan payload. `partial` allows updates that only touch some fields. */
export const parsePlanInput = (body: unknown, partial = false): Partial<PlanInput> => {
  if (!body || typeof body !== "object") throw new BadRequestError("Plan details are required");
  const input = body as Record<string, unknown>;
  const result: Partial<PlanInput> = {};
  const required = (key: string) => !partial || input[key] !== undefined;

  if (required("code")) {
    const code = typeof input.code === "string" ? input.code.trim().toLowerCase() : "";
    if (!PLAN_CODE_PATTERN.test(code)) {
      throw new BadRequestError("Plan code must be 2–40 lowercase letters, numbers or dashes (e.g. quarterly)");
    }
    if (code === "free") throw new BadRequestError('"free" is reserved');
    result.code = code;
  }
  if (required("name")) {
    const name = typeof input.name === "string" ? input.name.trim() : "";
    if (name.length < 2 || name.length > 60) throw new BadRequestError("Plan name must be 2–60 characters");
    result.name = name;
  }
  if (input.description !== undefined) {
    if (typeof input.description !== "string" || input.description.length > 240) {
      throw new BadRequestError("Description must be at most 240 characters");
    }
    result.description = input.description.trim();
  }
  if (required("price")) {
    const price = Number(input.price);
    if (!Number.isFinite(price) || price < 1 || price > 1_000_000) throw new BadRequestError("Price must be between 1 and 1,000,000");
    result.price = Math.round(price * 100) / 100;
  }
  if (required("durationDays")) {
    const days = Number(input.durationDays);
    if (!Number.isInteger(days) || days < 1 || days > 3650) throw new BadRequestError("Duration must be 1–3650 days");
    result.durationDays = days;
  }
  if (input.features !== undefined) {
    if (!Array.isArray(input.features)) throw new BadRequestError("Features must be a list");
    result.features = input.features
      .filter((feature): feature is string => typeof feature === "string")
      .map((feature) => feature.trim())
      .filter(Boolean)
      .slice(0, 12)
      .map((feature) => feature.slice(0, 120));
  }
  for (const flag of ["isActive", "isFeatured"] as const) {
    if (input[flag] !== undefined) {
      if (typeof input[flag] !== "boolean") throw new BadRequestError(`${flag} must be true or false`);
      result[flag] = input[flag] as boolean;
    }
  }
  if (input.sortOrder !== undefined) {
    const order = Number(input.sortOrder);
    if (!Number.isInteger(order)) throw new BadRequestError("Sort order must be a whole number");
    result.sortOrder = order;
  }
  return result;
};
