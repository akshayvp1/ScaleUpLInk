import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Calendar, Crown, Users } from "lucide-react";

import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { UserAvatar } from "../common/UserAvatar";
import subscriptionService, { type SubscriptionStatus } from "../../services/subscription/subscriptionService";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { formatDate } from "../../lib/format";

/** Right-hand column on the home feed (desktop only). */
export function FeedSidebar() {
  const user = useCurrentUser();
  const [status, setStatus] = useState<SubscriptionStatus | null>(null);

  useEffect(() => {
    subscriptionService
      .getOverview()
      .then((overview) => setStatus(overview.status))
      .catch(() => setStatus(null));
  }, []);

  return (
    <div className="space-y-4">
      <Card className="gap-0 overflow-hidden rounded-2xl border-border/70 py-0 shadow-soft">
        <div className="h-16 bg-gradient-to-r from-primary/70 to-sky-400/70" />
        <div className="-mt-8 flex flex-col items-center px-4 pb-4 text-center">
          <Link to="/profile" aria-label="View your profile" className="rounded-full">
            <UserAvatar name={user.name} src={user.profileImage} className="size-16 border-4 border-card" />
          </Link>
          <Link to="/profile" className="mt-2 font-semibold hover:underline">
            {user.name}
          </Link>
          <p className="text-xs capitalize text-muted-foreground">{user.profession || user.role}</p>
        </div>
        <nav className="border-t border-border/70 p-2 text-sm">
          <SidebarLink to="/investors" icon={<Briefcase className="size-4" />} label="Find investors" />
          <SidebarLink to="/events" icon={<Calendar className="size-4" />} label="Upcoming events" />
          <SidebarLink to="/search" icon={<Users className="size-4" />} label="Grow your network" />
        </nav>
      </Card>

      {status && user.role !== "investor" && (
        <Card className="gap-3 rounded-2xl border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-transparent p-4 shadow-soft">
          <div className="flex items-center gap-2 font-semibold">
            <Crown className="size-5 text-amber-600" /> {status.isActive ? "Premium member" : "Go Premium"}
          </div>
          <p className="text-sm text-muted-foreground">
            {status.isActive
              ? `Unlimited investor connections until ${formatDate(status.currentPeriodEnd)}.`
              : "Connect with unlimited investors and pitch your startup. ₹199/month or ₹999/year."}
          </p>
          <Button asChild size="sm" variant={status.isActive ? "outline" : "default"}>
            <Link to="/subscription">{status.isActive ? "Manage plan" : "See plans"}</Link>
          </Button>
        </Card>
      )}
    </div>
  );
}

function SidebarLink({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
      {icon}
      {label}
    </Link>
  );
}

export default FeedSidebar;
