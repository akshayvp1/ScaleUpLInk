import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useSelector } from "react-redux";
import { AlertCircle, CheckCircle2, Building2 } from "lucide-react";

import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { AuthLayout } from "../auth/AuthLayout";
import { AuthHeader } from "../auth/AuthHeader";
import { FormField } from "../auth/FormField";
import authService from "../../services/user/authService";
import { RootState } from "../../redux/app/store";
import { INVESTOR_FIELDS, type InvestorRegistrationForm } from "./register/investorRegisterFields";

const REDIRECT_DELAY_MS = 1500;

export default function InvestorRegistrationPage() {
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const redirectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tempUser = useSelector((state: RootState) => state.tempUser.tempUser);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InvestorRegistrationForm>({ mode: "onChange" });

  useEffect(() => () => {
    if (redirectTimer.current) clearTimeout(redirectTimer.current);
  }, []);

  const onSubmit = async (data: InvestorRegistrationForm) => {
    if (isLoading) return;
    setIsLoading(true);
    setErrorMessage("");
    setSuccessMessage("");
    const userData = {
      name: tempUser?.name,
      email: tempUser?.email,
      role: tempUser?.role,
      companyName: data.companyName,
      companyFounded: data.companyFounded,
      businessRegNumber: data.businessRegNumber,
      contactNumber: data.contactNumber,
    };
    try {
      await authService.completeProfile(userData);
      // Show the success message, then move on. Stay "loading" so the form can't be resubmitted.
      setSuccessMessage("Registration Successful 🎉");
      redirectTimer.current = setTimeout(() => navigate("/profession"), REDIRECT_DELAY_MS);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Registration failed. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout contentClassName="max-w-lg">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        <AuthHeader
          icon={<Building2 className="size-6" />}
          title="Investor registration"
          description="Tell us about your firm so founders can learn more about you."
        />

        {successMessage && (
          <Alert variant="success">
            <CheckCircle2 />
            <div>
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{successMessage}</AlertDescription>
            </div>
          </Alert>
        )}
        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle />
            <div>
              <AlertTitle>Registration failed</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </div>
          </Alert>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {INVESTOR_FIELDS.map((field) => (
            <FormField key={field.name} id={field.name} label={field.label} required error={errors[field.name]?.message}>
              <Input
                id={field.name}
                type={field.type}
                inputMode={field.inputMode}
                autoComplete={field.autoComplete}
                placeholder={field.placeholder}
                {...register(field.name, field.rules)}
                aria-invalid={Boolean(errors[field.name])}
              />
            </FormField>
          ))}

          <Button type="submit" size="lg" className="w-full" loading={isLoading}>
            Complete registration
          </Button>
        </form>
      </motion.div>
    </AuthLayout>
  );
}
