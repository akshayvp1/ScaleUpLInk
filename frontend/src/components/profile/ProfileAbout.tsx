import type { ReactNode } from "react";
import { Briefcase, Lock, User } from "lucide-react";

import { UserRole, type IUser } from "../../types/auth/auth.types";

interface ProfileAboutProps {
  profile: IUser;
  /** Own profile: also show contact number and email. */
  showContactDetails?: boolean;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="text-foreground">
      <span className="font-medium">{label}:</span> {children}
    </p>
  );
}

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border/70 bg-muted/20 p-6">
      <h2 className="mb-5 flex items-center text-lg font-semibold text-foreground">
        {icon}
        {title}
      </h2>
      <div className="grid gap-4 text-sm sm:grid-cols-2">{children}</div>
    </div>
  );
}

/** Basic information, plus company details for investors. */
export function ProfileAbout({ profile, showContactDetails = false }: ProfileAboutProps) {
  const company = profile.investorDetails;

  return (
    <div className="space-y-5">
      <Section icon={<User className="mr-3 h-5 w-5 text-primary" />} title="Basic Information">
        <Field label="Bio">{profile.bio || "No bio"}</Field>
        <Field label="Profession">{profile.profession || "Not specified"}</Field>
        {showContactDetails && (
          <>
            <Field label="Contact">{profile.contactNumber || "Not specified"}</Field>
            <Field label="Email">{profile.email || "Not specified"}</Field>
          </>
        )}
      </Section>

      {profile.role === UserRole.INVESTOR && (
        <Section icon={<Briefcase className="mr-3 h-5 w-5 text-primary" />} title="Company Information">
          <Field label="Company">{company?.companyName || "N/A"}</Field>
          <Field label="Founded">{company?.companyFounded || "N/A"}</Field>
          {company?.companyRegistration ? (
            <Field label="Registration">{company.companyRegistration}</Field>
          ) : showContactDetails ? (
            <Field label="Registration">N/A</Field>
          ) : (
            // Other viewers only get the registration once connected.
            <p className="flex items-center gap-1.5 text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              Company registration unlocks after you connect.
            </p>
          )}
        </Section>
      )}
    </div>
  );
}

export default ProfileAbout;
