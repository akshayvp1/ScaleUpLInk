/**
 * Carries the forgot-password state between its three pages. sessionStorage
 * keeps it to this tab and clears it when the tab closes.
 */
const EMAIL_KEY = "password-reset:email";
const TOKEN_KEY = "password-reset:token";
const RESEND_AT_KEY = "password-reset:resend-at";

export const passwordResetSession = {
  start(email: string, resendInSeconds: number) {
    sessionStorage.setItem(EMAIL_KEY, email);
    sessionStorage.removeItem(TOKEN_KEY);
    this.setResendCooldown(resendInSeconds);
  },
  email: () => sessionStorage.getItem(EMAIL_KEY),
  token: () => sessionStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => sessionStorage.setItem(TOKEN_KEY, token),
  setResendCooldown: (seconds: number) => sessionStorage.setItem(RESEND_AT_KEY, String(Date.now() + seconds * 1000)),
  /** Seconds until another code may be requested. */
  resendWait: () => Math.max(0, Math.ceil((Number(sessionStorage.getItem(RESEND_AT_KEY)) - Date.now()) / 1000)),
  clear() {
    [EMAIL_KEY, TOKEN_KEY, RESEND_AT_KEY].forEach((key) => sessionStorage.removeItem(key));
  },
};
