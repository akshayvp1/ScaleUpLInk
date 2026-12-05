import { useRef, useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { toast } from "react-hot-toast";

import { Input } from "../../ui/input";
import { Button } from "../../ui/button";
import { AuthLayout } from "../../auth/AuthLayout";
import { AuthHeader } from "../../auth/AuthHeader";
import { FormAlert } from "../../auth/FormAlert";
import { FormField } from "../../auth/FormField";
import { PasswordInput } from "../../auth/PasswordInput";
import AdminAuthService from "../../../services/admin/adminAuthService";
import { getErrorMessage } from "../../../lib/apiError";
import { ADMIN_HOME } from "../../../routes/adminRoutes";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Admin console sign-in. */
export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const submitting = useRef(false);

  const emailValid = EMAIL_PATTERN.test(email.trim());
  const emailError = emailTouched && email.trim() && !emailValid ? "Please enter a valid email address" : undefined;
  const isFormValid = emailValid && password.trim().length > 0;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setEmailTouched(true);
    if (!isFormValid || submitting.current) return;

    submitting.current = true;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await AdminAuthService.signIn(email.trim(), password);
      toast.success("Your login was successful!", { duration: 3000, position: "top-right" });
      navigate(ADMIN_HOME, { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Incorrect email or password."));
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout
      brandEyebrow="Admin console"
      brandTitle="Manage your platform with confidence."
      brandSubtitle="Review users, moderate content, and keep the ScaleUp Link community thriving."
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        <AuthHeader
          icon={<ShieldCheck className="size-6" />}
          title="Admin sign in"
          description="Use your administrator credentials to access the console."
        />

        <FormAlert tone="error" title="Unable to sign in" message={errorMessage} />

        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4" noValidate>
          <FormField id="admin-email" label="Email address" required error={emailError}>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="admin@scaleuplink.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() => setEmailTouched(true)}
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "admin-email-error" : undefined}
            />
          </FormField>

          <FormField id="admin-password" label="Password" required>
            <PasswordInput
              id="admin-password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </FormField>

          <Button type="submit" size="lg" className="w-full" loading={isLoading} disabled={!isFormValid}>
            Sign in to console
          </Button>
        </form>

        <p className="text-muted-foreground text-center text-xs">Authorized personnel only. Activity is monitored.</p>
        <p className="text-center text-xs">
          <Link to="/signin" className="text-muted-foreground hover:text-foreground hover:underline">
            ← Member sign in
          </Link>
        </p>
      </motion.div>
    </AuthLayout>
  );
}
