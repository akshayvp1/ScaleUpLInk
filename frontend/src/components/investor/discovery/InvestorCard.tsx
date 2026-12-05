import type { ReactNode } from "react";
import { Briefcase, Building2, Check, Clock, MessageCircle, UserPlus, X } from "lucide-react";
import { Button } from "../../ui/button";
import { Badge } from "../../ui/badge";
import type { InvestorSummary } from "../../../services/investor/investorService";
import type { ConnectionStatusResult } from "../../../services/post/postService";
import { InvestorAvatar } from "./InvestorAvatar";

export interface ConnectionActions {
  connect: (investor: InvestorSummary) => void;
  cancel: (investor: InvestorSummary) => void;
  respond: (investor: InvestorSummary, accept: boolean) => void;
  message: (investor: InvestorSummary) => void;
}

interface ConnectActionProps {
  investor: InvestorSummary;
  status: ConnectionStatusResult;
  isBusy: boolean;
  actions: ConnectionActions;
}

/** Message / Pending / Accept+Ignore / Connect, depending on the connection status. */
export function InvestorConnectAction({ investor, status, isBusy, actions }: ConnectActionProps) {
  if (status.status === "accepted") {
    return (
      <Button size="sm" variant="outline" className="gap-1.5" onClick={() => actions.message(investor)}>
        <MessageCircle className="h-4 w-4" /> Message
      </Button>
    );
  }

  if (status.status === "pending" && status.isRequester) {
    return (
      <Button size="sm" variant="outline" className="gap-1.5" disabled={isBusy} onClick={() => actions.cancel(investor)}>
        <Clock className="h-4 w-4" /> Pending
      </Button>
    );
  }

  if (status.status === "pending") {
    return (
      <div className="flex gap-2">
        <Button size="sm" className="gap-1.5" disabled={isBusy} onClick={() => actions.respond(investor, true)}>
          <Check className="h-4 w-4" /> Accept
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={isBusy}
          onClick={() => actions.respond(investor, false)}
          aria-label="Ignore request"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <Button size="sm" className="gap-1.5" disabled={isBusy} onClick={() => actions.connect(investor)}>
      <UserPlus className="h-4 w-4" /> Connect
    </Button>
  );
}

interface InvestorCardProps {
  investor: InvestorSummary;
  onOpenProfile: (id: string) => void;
  action: ReactNode;
}

/** Directory card: avatar, firm, bio, interests and the connection action. */
export function InvestorCard({ investor, onOpenProfile, action }: InvestorCardProps) {
  const details = investor.investorDetails;
  return (
    <article
      className="flex cursor-pointer flex-col rounded-2xl border border-border bg-card p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-float"
      onClick={() => onOpenProfile(investor._id)}
    >
      <div className="flex items-start gap-3">
        <InvestorAvatar investor={investor} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-bold text-foreground">{investor.name}</h2>
          <p className="truncate text-sm text-muted-foreground">{investor.profession || "Investor"}</p>
        </div>
      </div>

      <div className="mt-4 space-y-1.5 text-sm">
        <p className="flex items-center gap-2 text-foreground">
          <Building2 className="h-4 w-4 shrink-0 text-primary" />
          <span className="truncate">{details?.companyName || "Independent investor"}</span>
        </p>
        {details?.companyFounded && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <Briefcase className="h-4 w-4 shrink-0" />
            Founded {details.companyFounded}
          </p>
        )}
      </div>

      <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">{investor.bio || "No bio added yet."}</p>

      {investor.interests && investor.interests.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {investor.interests.slice(0, 3).map((interest) => (
            <Badge key={interest} variant="secondary" className="rounded-full px-2 py-0.5 text-[11px] font-medium">
              {interest}
            </Badge>
          ))}
        </div>
      )}

      <div
        className="mt-4 flex items-center justify-between gap-2 border-t border-border/60 pt-4"
        onClick={(event) => event.stopPropagation()}
      >
        <Button
          variant="ghost"
          size="sm"
          className="px-2 text-muted-foreground hover:text-foreground"
          onClick={() => onOpenProfile(investor._id)}
        >
          View profile
        </Button>
        {action}
      </div>
    </article>
  );
}

export default InvestorCard;
