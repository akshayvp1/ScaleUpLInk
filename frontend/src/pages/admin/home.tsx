import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BadgeIndianRupee,
  CalendarCheck,
  CalendarClock,
  Crown,
  FileText,
  Film,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Skeleton } from "../../components/ui/skeleton";
import { PageHeader } from "../../components/common/PageHeader";
import { UserAvatar } from "../../components/common/UserAvatar";
import { DataState, StatCard } from "../../components/admin/shared/AdminUI";
import adminService, { type AdminStats } from "../../services/admin/adminService";
import { getErrorMessage } from "../../lib/apiError";
import { formatCurrency, timeAgo } from "../../lib/format";

const ADMIN_BASE = "/dashboard/admin-dashboard";

const monthLabel = (key: string) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, (month || 1) - 1, 1).toLocaleString(undefined, { month: "short" });
};

function RevenueChart({ data }: { data: AdminStats["revenue"]["monthly"] }) {
  const max = Math.max(1, ...data.map((row) => row.subscriptions + row.tickets));
  return (
    <div>
      <div className="flex h-48 items-end gap-2 sm:gap-4" role="img" aria-label="Revenue for the last six months">
        {data.map((row) => {
          const total = row.subscriptions + row.tickets;
          return (
            <div key={row.month} className="group flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-medium tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                {formatCurrency(total)}
              </span>
              <div className="flex w-full max-w-12 flex-col justify-end overflow-hidden rounded-t-md bg-muted" style={{ height: "100%" }}>
                <div className="w-full bg-sky-500" style={{ height: `${(row.tickets / max) * 100}%` }} title={`Tickets: ${formatCurrency(row.tickets)}`} />
                <div
                  className="w-full bg-primary"
                  style={{ height: `${(row.subscriptions / max) * 100}%` }}
                  title={`Subscriptions: ${formatCurrency(row.subscriptions)}`}
                />
              </div>
              <span className="text-xs text-muted-foreground">{monthLabel(row.month)}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-primary" /> Subscriptions
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm bg-sky-500" /> Event tickets
        </span>
      </div>
    </div>
  );
}

const AdminHome = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await adminService.getStats());
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load dashboard stats."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const skeleton = (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 8 }).map((_, index) => (
        <Skeleton key={index} className="h-24 rounded-xl" />
      ))}
    </div>
  );

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader
        title="Dashboard"
        description="A live overview of users, content, events and revenue."
        actions={
          <Button variant="outline" onClick={() => void load()} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : undefined} /> Refresh
          </Button>
        }
      />

      <DataState loading={loading} error={error} isEmpty={!stats} onRetry={() => void load()} skeleton={skeleton}>
        {stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total users"
                value={stats.users.total.toLocaleString()}
                hint={`${stats.users.entrepreneurs} entrepreneurs · ${stats.users.investors} investors`}
                icon={Users}
              />
              <StatCard label="New this month" value={stats.users.newThisMonth.toLocaleString()} hint={`${stats.users.blocked} blocked`} icon={UserPlus} tone="sky" />
              <StatCard label="Premium members" value={stats.users.premium.toLocaleString()} hint="Active subscriptions" icon={Crown} tone="amber" />
              <StatCard
                label="Total revenue"
                value={formatCurrency(stats.revenue.total)}
                hint={`${formatCurrency(stats.revenue.subscriptions)} subs · ${formatCurrency(stats.revenue.tickets)} tickets`}
                icon={BadgeIndianRupee}
                tone="emerald"
              />
              <StatCard
                label="Events awaiting review"
                value={(stats.events.pending ?? 0).toLocaleString()}
                hint={<Link to={`${ADMIN_BASE}/events?status=pending`} className="text-primary hover:underline">Review now</Link>}
                icon={CalendarClock}
                tone="amber"
              />
              <StatCard
                label="Live events"
                value={(stats.events.approve ?? 0).toLocaleString()}
                hint={`${stats.events.completed ?? 0} completed · ${stats.events.total} total`}
                icon={CalendarCheck}
                tone="emerald"
              />
              <StatCard label="Posts" value={stats.content.posts.toLocaleString()} hint={`${stats.content.hiddenPosts} hidden`} icon={FileText} tone="sky" />
              <StatCard label="Active stories" value={stats.content.activeStories.toLocaleString()} hint="Expire after 24 hours" icon={Film} tone="rose" />
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle className="text-base">Revenue — last 6 months</CardTitle>
                </CardHeader>
                <CardContent>
                  <RevenueChart data={stats.revenue.monthly} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Top event hosts</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {stats.topHosts.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No events have been created yet.</p>
                  ) : (
                    stats.topHosts.map((host, index) => (
                      <div key={host._id} className="flex items-center gap-3">
                        <span className="w-4 text-sm font-semibold text-muted-foreground">{index + 1}</span>
                        <UserAvatar name={host.name} src={host.profileImage} className="size-9" />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{host.name}</span>
                        <span className="text-sm text-muted-foreground">
                          {host.events} {host.events === 1 ? "event" : "events"}
                        </span>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base">Newest members</CardTitle>
                <Button asChild variant="ghost" size="sm">
                  <Link to={`${ADMIN_BASE}/users`}>View all</Link>
                </Button>
              </CardHeader>
              <CardContent className="divide-y divide-border">
                {stats.recentUsers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No users yet.</p>
                ) : (
                  stats.recentUsers.map((user) => (
                    <div key={user._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <UserAvatar name={user.name} src={user.profileImage} className="size-9" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                      <span className="hidden text-xs capitalize text-muted-foreground sm:block">{user.role}</span>
                      <span className="text-xs text-muted-foreground">{timeAgo(user.createdAt)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </DataState>
    </div>
  );
};

export default AdminHome;
