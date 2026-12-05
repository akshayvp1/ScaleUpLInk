import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { UserPlus } from "lucide-react";

import { Button } from "../../components/ui/button";
import { AuthLayout } from "../auth/AuthLayout";
import { AuthHeader } from "../auth/AuthHeader";
import { FormAlert } from "../auth/FormAlert";
import { RoleTabs } from "./signup/RoleTabs";
import { AccountFields } from "./signup/AccountFields";
import { CompanyFields } from "./signup/CompanyFields";
import { useSignUpForm } from "./signup/useSignUpForm";

export default function RegisterPage() {
  const { form, step, setStep, role, onRoleChange, goToNextStep, onSubmit, isLoading, errorMessage, successMessage } =
    useSignUpForm();

  return (
    <AuthLayout contentClassName="max-w-xl">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="space-y-6"
      >
        <AuthHeader
          icon={<UserPlus className="size-6" />}
          title="Create your account"
          description="Join a community of founders, investors, and professionals."
        />

        <RoleTabs role={role} onChange={onRoleChange} />

        <FormAlert tone="error" title="Registration failed" message={errorMessage} />
        <FormAlert tone="success" title="Success" message={successMessage} />

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {step === 1 && (
            <>
              <AccountFields form={form} />
              {role === "investor" ? (
                <Button type="button" size="lg" className="w-full" onClick={goToNextStep}>
                  Continue
                </Button>
              ) : (
                <Button type="submit" size="lg" className="w-full" loading={isLoading}>
                  Create account
                </Button>
              )}
            </>
          )}

          {role === "investor" && step === 2 && (
            <>
              <CompanyFields form={form} />
              <div className="flex gap-3">
                <Button type="button" variant="outline" size="lg" className="flex-1" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button type="submit" size="lg" className="flex-1" loading={isLoading}>
                  Create account
                </Button>
              </div>
            </>
          )}
        </form>

        <p className="text-muted-foreground text-center text-sm">
          Already have an account?{" "}
          <Link to="/signin" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </AuthLayout>
  );
}
