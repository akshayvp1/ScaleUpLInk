import type { IUser } from "../../../types/auth/auth.types";

export const TOAST_OPTIONS = { duration: 3000, position: "top-right" } as const;

/** Where a freshly signed-in user should land, based on onboarding progress. */
export function getOnboardingPath(user?: IUser | null): string {
  if (!user?.profession) return "/profession";
  if (!user.interests?.length && !user.interestRefs?.length) return "/choose-interest";
  return "/home";
}
