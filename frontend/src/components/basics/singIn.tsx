import { useState } from "react";
import { Link } from "react-router-dom";
import { LogIn } from "lucide-react";

import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { AuthCard } from "../auth/AuthCard";
import { FormAlert } from "../auth/FormAlert";
import { FormField } from "../auth/FormField";
import { PasswordInput } from "../auth/PasswordInput";
import { GoogleSignIn } from "./signin/GoogleSignIn";
import { useSignInForm } from "./signin/useSignInForm";

export default function LoginPage() {
  const { email, password, setEmail, setPassword, emailError, passwordError, isValid, isLoading, handleSubmit } =
    useSignInForm();
  const [errorMessage, setErrorMessage] = useState("");

  return (
    <AuthCard icon={<LogIn className="size-6" />} title="Welcome back" description="Sign in to continue to your dashboard.">
      <FormAlert tone="error" title="Unable to sign in" message={errorMessage} />

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <FormField id="email" label="Email address" required error={emailError}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "email-error" : undefined}
          />
        </FormField>

        <FormField id="password" label="Password" required error={passwordError}>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? "password-error" : undefined}
          />
        </FormField>

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-primary text-sm font-medium hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={isLoading} disabled={!isValid}>
          Sign in
        </Button>
      </form>

      <GoogleSignIn onError={setErrorMessage} />

      <p className="text-muted-foreground text-center text-sm">
        Don&apos;t have an account?{" "}
        <Link to="/signup" className="text-primary font-medium hover:underline">
          Create one
        </Link>
      </p>
      <p className="text-center text-xs">
        <Link to="/admin/signin" className="text-muted-foreground hover:text-foreground hover:underline">
          Admin login
        </Link>
      </p>
    </AuthCard>
  );
}
