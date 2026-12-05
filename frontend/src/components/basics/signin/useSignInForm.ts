import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";

import authService from "../../../services/user/authService";
import { getErrorMessage } from "../../../lib/apiError";
import { isValidEmail } from "../../../utils/authValidation";
import { getOnboardingPath, TOAST_OPTIONS } from "./onboardingPath";

function validate(email: string, password: string) {
  const emailError = email.trim() && !isValidEmail(email) ? "Please enter a valid email address" : "";
  const passwordError = password.trim() ? "" : "Please enter your password";
  return { emailError, passwordError, isValid: Boolean(email.trim()) && !emailError && !passwordError };
}

/** Email/password sign-in state, validation and submit handler. */
export function useSignInForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const submittingRef = useRef(false);

  const { emailError, passwordError, isValid } = validate(email, password);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordTouched(true);
    if (!isValid || submittingRef.current) return;

    submittingRef.current = true;
    setIsLoading(true);
    try {
      const result = await authService.signIn({ email: email.trim().toLowerCase(), password });
      toast.success("Your login was successful!", TOAST_OPTIONS);
      navigate(getOnboardingPath(result?.user));
    } catch (error) {
      toast.error(getErrorMessage(error, "Login failed. Please try again."), TOAST_OPTIONS);
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  return {
    email,
    password,
    setEmail,
    setPassword: (value: string) => {
      setPassword(value);
      setPasswordTouched(true);
    },
    emailError,
    // Don't flag the empty password before the user has interacted with it.
    passwordError: passwordTouched ? passwordError : "",
    isValid,
    isLoading,
    handleSubmit,
  };
}
