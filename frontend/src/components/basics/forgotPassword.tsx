import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";

import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { AuthCard } from "../auth/AuthCard";
import { FormAlert } from "../auth/FormAlert";
import { FormField } from "../auth/FormField";
import passwordResetApi from "../../services/auth/passwordResetApi";
import { passwordResetSession } from "../../lib/passwordResetSession";
import { getErrorMessage } from "../../lib/apiError";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Step 1 of 3: ask for the account email and send a reset code. */
export default function ForgotPasswordEmailPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState(passwordResetSession.email() ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(value)) {
      setError("Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { resendInSeconds } = await passwordResetApi.requestCode(value);
      passwordResetSession.start(value, resendInSeconds);
      navigate("/forgot-password-otp");
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't send the code. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      icon={<KeyRound className="size-6" />}
      title="Forgot password?"
      description="Enter your account email and we'll send you a 6-digit code."
    >
      <FormAlert tone="error" title="Couldn't send the code" message={error} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField id="email" label="Email address" required>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            autoFocus
            aria-invalid={Boolean(error)}
          />
        </FormField>
        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Send code
        </Button>
      </form>
      <p className="text-muted-foreground text-center text-sm">
        Remembered it?{" "}
        <Link to="/signin" className="text-primary font-medium hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthCard>
  );
}
