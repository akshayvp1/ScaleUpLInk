import { useNavigate } from "react-router-dom";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { toast } from "react-hot-toast";

import authService from "../../../services/user/authService";
import { getErrorMessage } from "../../../lib/apiError";
import { useTheme } from "../../theme-provider";
import { getOnboardingPath, TOAST_OPTIONS } from "./onboardingPath";

interface GoogleSignInProps {
  /** Called with a message when Google sign-in fails, or with "" when a new attempt starts. */
  onError: (message: string) => void;
}

/** "Or continue with" divider plus the Google sign-in button. */
export function GoogleSignIn({ onError }: GoogleSignInProps) {
  const navigate = useNavigate();
  const { theme } = useTheme();

  const handleSuccess = async (credentialResponse: CredentialResponse) => {
    onError("");
    if (!credentialResponse.credential) {
      toast.error("Google credential was not received.");
      return;
    }
    try {
      const result = await authService.verifyGoogleToken(credentialResponse.credential);
      toast.success("Google authentication successful!", TOAST_OPTIONS);
      const next = result.partialUser ? "/role" : getOnboardingPath(result.user);
      setTimeout(() => navigate(next), 2000);
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to verify Google credentials. Please try again."), TOAST_OPTIONS);
    }
  };

  return (
    <>
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background text-muted-foreground px-2">or continue with</span>
        </div>
      </div>

      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => onError("Google login failed. Please try again or use email login.")}
          useOneTap
          theme={theme === "dark" ? "filled_black" : "outline"}
          size="large"
          text="signin_with"
          shape="rectangular"
          logo_alignment="left"
        />
      </div>
    </>
  );
}
