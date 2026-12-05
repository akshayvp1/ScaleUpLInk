import UsernameField from "../common/UsernameField";
import AiWriteButton from "../ai/AiWriteButton";
import aiService from "../../services/ai/aiService";
import ProfileModal from "./ProfileModal";
import ProfileImagePicker from "./ProfileImagePicker";
import type { ProfileData } from "./useOwnProfile";

const BIO_MAX = 300;
const INPUT_CLASS =
  "w-full px-4 py-2 rounded-md border border-border bg-background text-foreground focus:border-primary";

interface EditProfileDialogProps {
  isOpen: boolean;
  onClose: () => void;
  draft: ProfileData;
  /** The saved username, always "available" to its owner. */
  currentUsername?: string;
  onChange: (patch: Partial<ProfileData>) => void;
  onUsernameValidityChange: (valid: boolean) => void;
  onSave: () => void;
}

export function EditProfileDialog({
  isOpen,
  onClose,
  draft,
  currentUsername,
  onChange,
  onUsernameValidityChange,
  onSave,
}: EditProfileDialogProps) {
  const bio = draft.bio || "";

  return (
    <ProfileModal isOpen={isOpen} onClose={onClose} title="Edit Profile" widthClassName="max-w-2xl">
      <div className="flex flex-col md:flex-row md:space-x-8">
        <ProfileImagePicker src={draft.profileImage} onUploaded={(url) => onChange({ profileImage: url })} />
        <div className="space-y-4 flex-grow">
          <div>
            <label className="block text-sm font-medium text-foreground">Name</label>
            <input
              type="text"
              value={draft.name || ""}
              onChange={(e) => onChange({ name: e.target.value || null })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label htmlFor="profile-username" className="block text-sm font-medium text-foreground">
              Username
            </label>
            <UsernameField
              id="profile-username"
              value={draft.username ?? ""}
              current={currentUsername}
              onChange={(username) => onChange({ username })}
              onValidityChange={onUsernameValidityChange}
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <label className="block text-sm font-medium text-foreground">Bio</label>
              <AiWriteButton
                feature="profileWriter"
                title="Write your bio"
                description="Uses your role, profession and interests. Add anything else you want highlighted."
                promptLabel="Highlights (optional)"
                promptPlaceholder="e.g. 2x founder, building climate fintech, ex-Razorpay"
                requirePrompt={false}
                draft={bio}
                generate={({ prompt, draft: current }) => aiService.writeBio({ notes: prompt, draft: current })}
                onApply={(text) => onChange({ bio: text.slice(0, BIO_MAX) })}
              />
            </div>
            <textarea
              value={bio}
              onChange={(e) => onChange({ bio: e.target.value })}
              className={INPUT_CLASS}
              rows={4}
              maxLength={BIO_MAX}
            />
            <p className="mt-1 text-right text-xs text-muted-foreground">
              {bio.length}/{BIO_MAX}
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground">Contact Number</label>
            <input
              type="text"
              value={draft.contactNumber || ""}
              onChange={(e) => onChange({ contactNumber: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end sm:space-x-4">
        <button
          type="button"
          onClick={onClose}
          className="px-6 py-2 text-muted-foreground hover:bg-muted rounded-md"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onSave}
          className="px-6 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
        >
          Save Changes
        </button>
      </div>
    </ProfileModal>
  );
}

export default EditProfileDialog;
