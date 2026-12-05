import { AlertCircle, CheckCircle2 } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "../ui/alert";

interface FormAlertProps {
  tone: "success" | "error";
  title: string;
  message?: string | null;
}

/** Success / error banner used by every auth form. Renders nothing without a message. */
export function FormAlert({ tone, title, message }: FormAlertProps) {
  if (!message) return null;
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <Alert variant={tone === "success" ? "success" : "destructive"} role={tone === "error" ? "alert" : "status"}>
      <Icon />
      <div>
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription>{message}</AlertDescription>
      </div>
    </Alert>
  );
}
