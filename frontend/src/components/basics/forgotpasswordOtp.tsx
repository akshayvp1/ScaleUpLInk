import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { KeyRound } from "lucide-react";

import { Button } from "../ui/button";
import { AuthCard } from "../auth/AuthCard";
import { FormAlert } from "../auth/FormAlert";
import { OtpInput } from "../auth/OtpInput";
import passwordResetApi from "../../services/auth/passwordResetApi";
import { passwordResetSession } from "../../lib/passwordResetSession";
import { getErrorMessage } from "../../lib/apiError";
import { cn } from "../../lib/utils";

/** Step 2 of 3: verify the emailed code. */
export default function ResetPasswordOTPVerification() {
  const navigate = useNavigate();
  const email = passwordResetSession.email();
  const [otp, setOtp] = useState("");
  const [otpKey, setOtpKey] = useState(0);
  const [wait, setWait] = useState(passwordResetSession.resendWait);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setTimeout(() => setWait(passwordResetSession.resendWait()), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  if (!email) return <Navigate to="/forgot-password" replace />;

  const resend = async () => {
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      const { resendInSeconds } = await passwordResetApi.requestCode(email);
      passwordResetSession.setResendCooldown(resendInSeconds);
      setWait(resendInSeconds);
      setOtp("");
      setOtpKey((key) => key + 1);
      setNotice("A new code is on its way.");
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't resend the code."));
    } finally {
      setResending(false);
    }
  };

  const verify = async () => {
    if (!/^\d{6}$/.test(otp)) {
      setError("Enter the 6-digit code.");
      return;
    }
    setVerifying(true);
    setError(null);
    setNotice(null);
    try {
      passwordResetSession.setToken(await passwordResetApi.verifyCode(email, otp));
      navigate("/create-new-password");
    } catch (err) {
      setError(getErrorMessage(err, "That code didn't work. Please try again."));
      setOtp("");
      setOtpKey((key) => key + 1);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AuthCard icon={<KeyRound className="size-6" />} title="Enter reset code" description={`We sent a 6-digit code to ${email}. It's valid for 10 minutes.`}>
      <FormAlert tone="success" title="Code sent" message={notice} />
      <FormAlert tone="error" title="Verification failed" message={error} />

      <OtpInput key={otpKey} value={otp} onChange={setOtp} autoFocus invalid={Boolean(error)} disabled={verifying} />

      <p className="text-muted-foreground text-center text-sm">
        Didn&apos;t get it? Check spam, or{" "}
        <button
          type="button"
          onClick={() => void resend()}
          disabled={wait > 0 || resending}
          className={cn("font-medium", wait > 0 || resending ? "text-muted-foreground/60 cursor-not-allowed" : "text-primary hover:underline")}
        >
          {resending ? "sending…" : wait > 0 ? `resend in ${wait}s` : "resend the code"}
        </button>
      </p>

      <Button size="lg" className="w-full" disabled={otp.length !== 6} loading={verifying} onClick={() => void verify()}>
        Verify code
      </Button>

      <p className="text-muted-foreground text-center text-sm">
        Wrong email?{" "}
        <Link to="/forgot-password" className="text-primary font-medium hover:underline">
          Change it
        </Link>
      </p>
    </AuthCard>
  );
}
