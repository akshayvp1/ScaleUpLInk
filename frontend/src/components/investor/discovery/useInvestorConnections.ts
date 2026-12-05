import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-hot-toast";
import { setSelectedContact } from "../../../redux/features/chat/chatSlice";
import { setSelectedGroup } from "../../../redux/features/chat/groupSlice";
import type { UserList } from "../../../types/chat/types";
import type { InvestorSummary } from "../../../services/investor/investorService";
import postService, { type ConnectionStatusResult } from "../../../services/post/postService";

const NONE: ConnectionStatusResult = { status: "none" };

/** Connection status per investor plus connect/cancel/respond/message actions. */
export function useInvestorConnections(investors: InvestorSummary[], currentUserId: string) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [statuses, setStatuses] = useState<Record<string, ConnectionStatusResult>>({});
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());

  const investorIds = useMemo(() => investors.map((investor) => investor._id), [investors]);

  useEffect(() => {
    if (!currentUserId || investorIds.length === 0) return;
    let cancelled = false;

    void Promise.all(
      investorIds.map(async (id) => {
        const status = await postService.getConnectionStatus(id).catch(() => NONE);
        return [id, status] as const;
      }),
    ).then((entries) => {
      if (!cancelled) setStatuses((previous) => ({ ...previous, ...Object.fromEntries(entries) }));
    });

    return () => {
      cancelled = true;
    };
  }, [currentUserId, investorIds]);

  const setStatus = (id: string, status: ConnectionStatusResult) =>
    setStatuses((previous) => ({ ...previous, [id]: status }));

  const withBusy = async (id: string, action: () => Promise<void>) => {
    // One request at a time per investor, so double clicks can't send duplicates.
    if (busyIds.has(id)) return;
    setBusyIds((previous) => new Set(previous).add(id));
    try {
      await action();
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setBusyIds((previous) => {
        const next = new Set(previous);
        next.delete(id);
        return next;
      });
    }
  };

  const connect = (investor: InvestorSummary) =>
    withBusy(investor._id, async () => {
      const created = await postService.sendConnectionRequest(investor._id);
      setStatus(investor._id, { status: "pending", connectionId: created._id, isRequester: true });
      toast.success(`Connection request sent to ${investor.name}`);
    });

  const cancel = (investor: InvestorSummary) => {
    const connectionId = statuses[investor._id]?.connectionId;
    if (!connectionId) return;
    void withBusy(investor._id, async () => {
      await postService.cancelConnectionRequest(connectionId);
      setStatus(investor._id, NONE);
    });
  };

  const respond = (investor: InvestorSummary, accept: boolean) => {
    const connectionId = statuses[investor._id]?.connectionId;
    if (!connectionId) return;
    void withBusy(investor._id, async () => {
      await postService.respondToConnectionRequest(connectionId, accept);
      setStatus(investor._id, { status: accept ? "accepted" : "rejected", connectionId });
      toast.success(accept ? `You're now connected with ${investor.name}` : "Request ignored");
    });
  };

  const message = (investor: InvestorSummary) => {
    const contact: UserList = {
      _id: investor._id,
      name: investor.name,
      profession: investor.profession,
      profileImage: investor.profileImage,
      role: investor.role,
    };
    dispatch(setSelectedGroup(null));
    dispatch(setSelectedContact(contact));
    navigate(`/chat?userId=${encodeURIComponent(contact._id)}`);
  };

  const statusFor = (id: string) => statuses[id] ?? NONE;

  return { statusFor, isBusy: (id: string) => busyIds.has(id), connect, cancel, respond, message };
}
