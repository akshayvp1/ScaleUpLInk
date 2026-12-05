import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Calendar, Check, Eye, MapPin, Ticket, X } from "lucide-react";
import toast from "react-hot-toast";

import { Card } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { PageHeader } from "../../components/common/PageHeader";
import { UserAvatar } from "../../components/common/UserAvatar";
import { DataState, ListToolbar, PaginationBar, StatusBadge, type StatusTone } from "../../components/admin/shared/AdminUI";
import adminService, { type AdminEvent, type AdminEventStatus } from "../../services/admin/adminService";
import { useAdminList } from "../../hooks/useAdminList";
import { getErrorMessage } from "../../lib/apiError";
import { formatCurrency, formatDate } from "../../lib/format";

const STATUS_META: Record<AdminEventStatus, { label: string; tone: StatusTone }> = {
  pending: { label: "Pending review", tone: "warning" },
  approve: { label: "Approved", tone: "success" },
  rejected: { label: "Rejected", tone: "danger" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  completed: { label: "Completed", tone: "info" },
};

const TABS: Array<{ value: string; label: string }> = [
  { value: "pending", label: "Pending" },
  { value: "approve", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "completed", label: "Completed" },
  { value: "all", label: "All" },
];

const MIN_REASON_LENGTH = 5;

const priceRange = (event: AdminEvent) => {
  if (!event.tickets?.length) return "Free";
  const prices = event.tickets.map((ticket) => ticket.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (max === 0) return "Free";
  return min === max ? formatCurrency(min) : `${formatCurrency(min)} – ${formatCurrency(max)}`;
};

const hasEnded = (event: AdminEvent) => {
  const end = new Date(event.endingDate);
  const match = /^(\d{1,2}):(\d{2})/.exec(event.endingTime ?? "");
  if (match) end.setHours(Number(match[1]), Number(match[2]), 0, 0);
  else end.setHours(23, 59, 59, 999);
  return end.getTime() < Date.now();
};

const EventManagement = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = TABS.some((tab) => tab.value === searchParams.get("status")) ? searchParams.get("status")! : "pending";
  const list = useAdminList(adminService.listEvents, { initialStatus, limit: 12 });

  const [viewing, setViewing] = useState<AdminEvent | null>(null);
  const [rejecting, setRejecting] = useState<AdminEvent | null>(null);
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const applyStatus = (event: AdminEvent, eventStatus: AdminEventStatus, rejectionReason?: string) => {
    // Drop the row when it no longer matches the active tab.
    if (list.status !== "all" && list.status !== eventStatus) list.removeItem((item) => item._id === event._id);
    else list.updateItem((item) => item._id === event._id, (item) => ({ ...item, eventStatus, rejectionReason }));
  };

  const approve = async (event: AdminEvent) => {
    setBusyId(event._id);
    try {
      await adminService.approveEvent(event._id);
      applyStatus(event, "approve");
      toast.success(`"${event.eventTitle}" is now live`);
      setViewing(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't approve the event."));
    } finally {
      setBusyId(null);
    }
  };

  const reject = async () => {
    if (!rejecting) return;
    const trimmed = reason.trim();
    setBusyId(rejecting._id);
    try {
      await adminService.rejectEvent(rejecting._id, trimmed);
      applyStatus(rejecting, "rejected", trimmed);
      toast.success("Event rejected. The host can see your reason.");
      setRejecting(null);
      setViewing(null);
      setReason("");
    } catch (err) {
      toast.error(getErrorMessage(err, "Couldn't reject the event."));
    } finally {
      setBusyId(null);
    }
  };

  const reviewActions = (event: AdminEvent, full = false) => {
    const canApprove = (event.eventStatus === "pending" || event.eventStatus === "rejected") && !hasEnded(event);
    const canReject = event.eventStatus === "pending" || event.eventStatus === "approve";
    return (
      <>
        {canReject && (
          <Button
            size="sm"
            variant="outline"
            className={full ? "flex-1 sm:flex-none" : undefined}
            onClick={() => setRejecting(event)}
            disabled={busyId === event._id}
          >
            <X /> Reject
          </Button>
        )}
        {canApprove && (
          <Button size="sm" className={full ? "flex-1 sm:flex-none" : undefined} onClick={() => void approve(event)} disabled={busyId === event._id}>
            <Check /> Approve
          </Button>
        )}
      </>
    );
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <PageHeader title="Events" description="Review new events before they go live. Approved events appear as upcoming until they end." />

      <Tabs value={list.status} onValueChange={list.setStatus}>
        <TabsList className="h-auto w-full flex-wrap justify-start sm:w-auto">
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="text-xs sm:text-sm">
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <ListToolbar search={list.search} onSearchChange={list.setSearch} placeholder="Search by title, city or venue" total={list.total} />

      <DataState
        loading={list.loading}
        error={list.error}
        isEmpty={list.items.length === 0}
        onRetry={() => void list.reload()}
        emptyTitle={list.status === "pending" ? "You're all caught up" : "No events found"}
        emptyDescription={list.status === "pending" ? "There are no events waiting for review." : "Try another tab or search."}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.items.map((event) => {
            const meta = STATUS_META[event.eventStatus] ?? STATUS_META.pending;
            const ended = hasEnded(event);
            return (
              <Card key={event._id} className="flex flex-col overflow-hidden p-0">
                <button type="button" className="relative aspect-[16/9] w-full bg-muted text-left" onClick={() => setViewing(event)}>
                  {event.mainBanner && <img src={event.mainBanner} alt="" className="size-full object-cover" loading="lazy" />}
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    {ended && event.eventStatus !== "completed" && <StatusBadge tone="neutral">Date passed</StatusBadge>}
                  </div>
                </button>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <h3 className="line-clamp-1 font-semibold">{event.eventTitle}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="size-3.5" /> {formatDate(event.startDate)} · {event.startTime}
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <MapPin className="size-3.5" />
                      <span className="truncate">
                        {event.venueName}, {event.city}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <UserAvatar name={event.user_id?.name} src={event.user_id?.profileImage} className="size-7" />
                    <span className="truncate text-sm">{event.user_id?.name ?? "Unknown host"}</span>
                  </div>
                  {event.eventStatus === "rejected" && event.rejectionReason && (
                    <p className="line-clamp-2 rounded-md bg-destructive/10 px-2 py-1 text-xs text-destructive">{event.rejectionReason}</p>
                  )}
                  <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                    <Button size="sm" variant="ghost" onClick={() => setViewing(event)}>
                      <Eye /> Details
                    </Button>
                    <div className="ml-auto flex gap-2">{reviewActions(event)}</div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
        <PaginationBar page={list.page} totalPages={list.totalPages} onPageChange={list.setPage} disabled={list.loading} />
      </DataState>

      {/* Details */}
      <Dialog open={viewing !== null} onOpenChange={(open) => !open && setViewing(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.eventTitle}</DialogTitle>
                <DialogDescription>
                  Submitted {formatDate(viewing.createdAt, true)} by {viewing.user_id?.name ?? "unknown host"}
                </DialogDescription>
              </DialogHeader>
              {viewing.mainBanner && <img src={viewing.mainBanner} alt="" className="aspect-[16/9] w-full rounded-lg object-cover" />}
              <div className="flex flex-wrap gap-2">
                <StatusBadge tone={STATUS_META[viewing.eventStatus]?.tone ?? "neutral"}>
                  {STATUS_META[viewing.eventStatus]?.label ?? viewing.eventStatus}
                </StatusBadge>
                <Badge variant="secondary">{viewing.eventType}</Badge>
                <Badge variant="secondary">{viewing.eventVisibility}</Badge>
                {viewing.ageRestriction && <Badge variant="destructive">18+</Badge>}
              </div>
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Starts</dt>
                  <dd className="font-medium">
                    {formatDate(viewing.startDate)} · {viewing.startTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Ends</dt>
                  <dd className="font-medium">
                    {formatDate(viewing.endingDate)}
                    {viewing.endingTime ? ` · ${viewing.endingTime}` : ""}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Venue</dt>
                  <dd className="font-medium">{viewing.venueAddress || `${viewing.venueName}, ${viewing.city}`}</dd>
                </div>
              </dl>
              <div>
                <p className="mb-1 text-sm text-muted-foreground">Description</p>
                <p className="whitespace-pre-line text-sm">{viewing.eventDescription}</p>
              </div>
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Ticket className="size-4" /> Tickets · {priceRange(viewing)}
                </p>
                <div className="divide-y divide-border rounded-lg border">
                  {viewing.tickets.map((ticket) => (
                    <div key={ticket.type} className="flex justify-between px-3 py-2 text-sm">
                      <span>{ticket.type}</span>
                      <span className="text-muted-foreground">
                        {ticket.price > 0 ? formatCurrency(ticket.price) : "Free"} · {ticket.quantity} seats
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              {viewing.eventStatus === "rejected" && viewing.rejectionReason && (
                <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">Rejection reason: {viewing.rejectionReason}</p>
              )}
              <DialogFooter className="flex-row gap-2">{reviewActions(viewing, true)}</DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject with reason */}
      <Dialog
        open={rejecting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setRejecting(null);
            setReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject “{rejecting?.eventTitle}”?</DialogTitle>
            <DialogDescription>The host will see this reason on their Hosting tab, so keep it clear and actionable.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="reject-reason">Reason</Label>
            <Textarea
              id="reject-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="e.g. The banner image is missing venue details."
              maxLength={500}
              rows={4}
            />
            <p className="text-right text-xs text-muted-foreground">{reason.length}/500</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => void reject()}
              disabled={reason.trim().length < MIN_REASON_LENGTH || busyId === rejecting?._id}
            >
              Reject event
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default EventManagement;
