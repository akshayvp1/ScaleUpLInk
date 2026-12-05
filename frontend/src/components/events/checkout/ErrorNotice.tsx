import { AlertCircle } from "lucide-react";

/** Red inline error box used in the checkout cards. */
export function ErrorNotice({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
      <AlertCircle className="h-5 w-5 flex-shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export default ErrorNotice;
