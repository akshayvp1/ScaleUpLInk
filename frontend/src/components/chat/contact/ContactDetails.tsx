import type { ReactNode } from "react";
import { AtSign, Briefcase, Building2, Mail, Phone } from "lucide-react";

function DetailRow({ icon, value, label, multiline = false }: { icon: ReactNode; value: string; label: string; multiline?: boolean }) {
  return (
    <div className={`flex ${multiline ? "items-start" : "items-center"} gap-3 rounded-xl px-2 py-2`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">{icon}</span>
      <div className="min-w-0">
        <p className={multiline ? "whitespace-pre-wrap text-sm text-foreground" : "text-sm font-medium text-foreground"}>{value}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

interface ContactDetailsProps {
  email?: string;
  contactNumber?: string;
  companyName?: string;
  bio?: string;
  isInvestor: boolean;
  isLoading: boolean;
}

/** Email, phone, company and bio rows of the contact info sheet. */
export function ContactDetails({ email, contactNumber, companyName, bio, isInvestor, isLoading }: ContactDetailsProps) {
  return (
    <div className="space-y-1 px-4 py-4">
      <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Contact details</p>
      {email && <DetailRow icon={<Mail className="h-4 w-4" />} value={email} label="Email" />}
      {contactNumber && <DetailRow icon={<Phone className="h-4 w-4" />} value={contactNumber} label="Phone" />}
      {companyName && (
        <DetailRow
          icon={isInvestor ? <Building2 className="h-4 w-4" /> : <Briefcase className="h-4 w-4" />}
          value={companyName}
          label="Company"
        />
      )}
      {bio && <DetailRow icon={<AtSign className="h-4 w-4" />} value={bio} label="About" multiline />}
      {!email && !contactNumber && !companyName && !bio && !isLoading && (
        <p className="px-2 py-3 text-sm text-muted-foreground">No additional details shared yet.</p>
      )}
    </div>
  );
}
