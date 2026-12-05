import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";

import authService from "../../../services/user/authService";
import { getErrorMessage } from "../../../lib/apiError";

export type SignUpRole = "entrepreneur" | "investor";

export interface SignUpFormValues {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  companyName: string;
  companyFounded: string;
  businessRegNumber: string;
  contactNumber: string;
  role: SignUpRole;
}

const STEP_ONE_FIELDS = ["name", "email", "contactNumber", "password", "confirmPassword"] as const;

/** State and handlers for the two-step sign-up form. */
export function useSignUpForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [role, setRole] = useState<SignUpRole>("entrepreneur");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const submittingRef = useRef(false);

  const form = useForm<SignUpFormValues>({ mode: "onChange", defaultValues: { role: "entrepreneur" } });
  const { watch, reset, trigger } = form;

  const onRoleChange = (newRole: SignUpRole) => {
    setRole(newRole);
    // Switching account type always restarts at step 1 (an entrepreneur has no step 2).
    setStep(1);
    setErrorMessage("");
    reset({ ...watch(), role: newRole });
  };

  const goToNextStep = async () => {
    if (await trigger([...STEP_ONE_FIELDS])) setStep(2);
  };

  const onSubmit = async (data: SignUpFormValues) => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const isInvestor = data.role === "investor";
      await authService.sendOtp(
        {
          name: data.name.trim(),
          email: data.email.trim().toLowerCase(),
          password: data.password,
          confirmPassword: data.confirmPassword,
          companyName: isInvestor ? data.companyName?.trim() : undefined,
          companyFounded: isInvestor ? data.companyFounded?.trim() : undefined,
          businessRegNumber: isInvestor ? data.businessRegNumber?.trim() : undefined,
          contactNumber: data.contactNumber.trim(),
          role: data.role,
        },
        data.role
      );
      setSuccessMessage("OTP Sent Successfully 🎉");
      navigate("/otp");
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Registration failed. Please try again."));
    } finally {
      submittingRef.current = false;
      setIsLoading(false);
    }
  };

  return {
    form,
    step,
    setStep,
    role,
    onRoleChange,
    goToNextStep,
    onSubmit: form.handleSubmit(onSubmit),
    isLoading,
    errorMessage,
    successMessage,
  };
}
