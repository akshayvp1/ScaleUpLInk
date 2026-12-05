import { useState, type FormEvent } from "react";
import { toast } from "react-hot-toast";

import authService from "../../services/user/authService";
import ProfileModal from "./ProfileModal";

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const INPUT_CLASS =
  "w-full px-4 py-2 rounded-md border border-border bg-background text-foreground focus:border-primary";

/** Returns [inline error, toast] for invalid input, or null when it can be submitted. */
function validate(current: string, next: string, confirm: string): [string, string] | null {
  if (!current || !next || !confirm) return ["All fields are required", "All fields are required"];
  if (next !== confirm) return ["New password and confirm password do not match", "Passwords do not match"];
  if (next.length < 8) {
    return ["New password must be at least 8 characters long", "New password must be at least 8 characters"];
  }
  return null;
}

export function ChangePasswordModal({ isOpen, onClose }: ChangePasswordModalProps) {
  const [fields, setFields] = useState({ current: "", next: "", confirm: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const invalid = validate(fields.current, fields.next, fields.confirm);
    if (invalid) {
      setError(invalid[0]);
      toast.error(invalid[1]);
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.changeOldPassword(fields.current, fields.next);
      toast.success("Password changed successfully!");
      setFields({ current: "", next: "", confirm: "" });
      onClose();
    } catch (err) {
      console.error("Error changing password:", err);
      setError("Failed to change password. Please check your current password.");
      toast.error("Failed to change password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const field = (key: keyof typeof fields, label: string) => (
    <div>
      <label className="block text-sm font-medium text-foreground">{label}</label>
      <input
        type="password"
        value={fields[key]}
        onChange={(e) => setFields((prev) => ({ ...prev, [key]: e.target.value }))}
        className={INPUT_CLASS}
        required
      />
    </div>
  );

  return (
    <ProfileModal isOpen={isOpen} onClose={onClose} title="Change Password">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <div className="text-destructive text-sm bg-destructive/10 p-2 rounded-md">{error}</div>}
        {field("current", "Current Password")}
        {field("next", "New Password")}
        {field("confirm", "Confirm New Password")}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end sm:space-x-4">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 text-muted-foreground hover:bg-muted rounded-md"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Changing..." : "Change Password"}
          </button>
        </div>
      </form>
    </ProfileModal>
  );
}

export default ChangePasswordModal;
