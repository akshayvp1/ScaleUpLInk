import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Lock } from "lucide-react";
import { toast } from "react-hot-toast";

import { Button } from "../ui/button";
import { AuthCard } from "../auth/AuthCard";
import { FormAlert } from "../auth/FormAlert";
import { FormField } from "../auth/FormField";
import { PasswordInput } from "../auth/PasswordInput";
import { PasswordRules } from "../auth/PasswordRules";
import passwordResetApi from "../../services/auth/passwordResetApi";
import { passwordResetSession } from "../../lib/passwordResetSession";
import { isStrongPassword } from "../../lib/passwordRules";
import { getErrorMessage } from "../../lib/apiError";

/** Step 3 of 3: choose the new password. */
export default function CreateNewPasswordPage() {
  const navigate = useNavigate();
  const email = passwordResetSession.email();
  const token = passwordResetSession.token();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!email || !token) return <Navigate to="/forgot-password" replace />;

  const mismatch = confirm.length > 0 && confirm !== password;
  const canSubmit = isStrongPassword(password) && confirm === password;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      await passwordResetApi.resetPassword(email, password, token);
      passwordResetSession.clear();
      toast.success("Password changed. Sign in with your new password.");
      navigate("/signin", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't change the password. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard icon={<Lock className="size-6" />} title="Set a new password" description={`For ${email}`}>
      <FormAlert tone="error" title="Couldn't reset password" message={error} />
      <form onSubmit={submit} className="space-y-4" noValidate>
        <FormField id="newPassword" label="New password" required>
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            placeholder="Enter a new password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoFocus
          />
        </FormField>
        <PasswordRules value={password} />
        <FormField id="confirmPassword" label="Confirm password" required error={mismatch ? "Passwords don't match." : undefined}>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Re-enter the new password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            aria-invalid={mismatch}
          />
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={!canSubmit} loading={submitting}>
          Change password
        </Button>
      </form>
      {error && /expired|start again/i.test(error) && (
        <p className="text-center text-sm">
          <Link to="/forgot-password" className="text-primary font-medium hover:underline">
            Request a new code
          </Link>
        </p>
      )}
    </AuthCard>
  );
}
