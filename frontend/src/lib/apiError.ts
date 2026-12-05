import { isAxiosError } from "axios";

interface ApiErrorBody {
  message?: string;
  error?: string;
  code?: string;
}

/** Best human-readable message from an API/Axios error. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (isAxiosError<ApiErrorBody>(error)) {
    const body = error.response?.data;
    if (body?.message) return body.message;
    if (body?.error) return body.error;
    if (error.code === "ECONNABORTED") return "The request timed out. Please try again.";
    if (!error.response) return "Can't reach the server. Check your connection.";
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function isSubscriptionRequired(error: unknown): boolean {
  return isAxiosError<ApiErrorBody>(error) && error.response?.status === 402;
}
