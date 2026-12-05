import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { PageHeader } from "../../components/common/PageHeader";
import { DataState, ListToolbar, PaginationBar } from "../../components/admin/shared/AdminUI";
import { TABS } from "../../components/admin/events/eventMeta";
import { AdminEventCard } from "../../components/admin/events/AdminEventCard";
import { EventDetailsDialog } from "../../components/admin/events/EventDetailsDialog";
import { EventReviewActions } from "../../components/admin/events/EventReviewActions";
import { RejectEventDialog } from "../../components/admin/events/RejectEventDialog";
import adminService, { type AdminEvent, type AdminEventStatus } from "../../services/admin/adminService";
import { useAdminList } from "../../hooks/useAdminList";
import { getErrorMessage } from "../../lib/apiError";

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

  const closeReject = () => {
    setRejecting(null);
    setReason("");
  };

  const reviewActions = (event: AdminEvent, full = false) => (
    <EventReviewActions
      event={event}
      full={full}
      busy={busyId === event._id}
      onReject={setRejecting}
      onApprove={(item) => void approve(item)}
    />
  );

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
          {list.items.map((event) => (
            <AdminEventCard key={event._id} event={event} onView={setViewing} actions={reviewActions(event)} />
          ))}
        </div>
        <PaginationBar page={list.page} totalPages={list.totalPages} onPageChange={list.setPage} disabled={list.loading} />
      </DataState>

      <EventDetailsDialog
        viewing={viewing}
        onClose={() => setViewing(null)}
        actions={viewing && reviewActions(viewing, true)}
      />

      <RejectEventDialog
        rejecting={rejecting}
        reason={reason}
        onReasonChange={setReason}
        busy={busyId === rejecting?._id}
        onCancel={closeReject}
        onConfirm={() => void reject()}
      />
    </div>
  );
};

export default EventManagement;
