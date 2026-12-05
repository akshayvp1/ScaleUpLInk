import User from "../../models/userModel";
import type { ActiveCallSession, CallType, SocketContext } from "../types";

interface CallStartData {
  callId: string;
  callType: CallType;
  targetUserId?: string;
  groupId?: string;
}

interface CallTargets {
  targetIds: string[];
  isGroup: boolean;
  groupId?: string;
  groupName?: string;
}

/** Thrown to answer the caller with a `call_error` carrying this message. */
class CallRequestError extends Error {}

const resolveTargets = async (ctx: SocketContext, data: CallStartData): Promise<CallTargets> => {
  const { userId, groupService, connectionService } = ctx;

  if (data.groupId) {
    const groupId = data.groupId;
    const memberIds = await groupService.getGroupMemberIds(groupId, userId);
    const group = await groupService.getGroupById(groupId);
    return {
      targetIds: memberIds.filter((memberId) => memberId !== userId),
      isGroup: true,
      groupId,
      groupName: group?.name,
    };
  }

  const targetUserId = data.targetUserId;
  if (!targetUserId || targetUserId === userId) {
    throw new CallRequestError("Invalid call recipient");
  }
  if (!(await connectionService.areConnected(userId, targetUserId))) {
    throw new CallRequestError("You can only call people you are connected with.");
  }
  return { targetIds: [targetUserId], isGroup: false };
};

/** Starting a call: validates the request, then rings every available invitee. */
export const registerCallStartHandler = (ctx: SocketContext): void => {
  const { io, socket, userId, userName, presence, calls } = ctx;

  socket.on("call_start", async (data: CallStartData) => {
    try {
      const callId = data?.callId?.trim();
      const callType = data?.callType;

      if (!callId || (callType !== "audio" && callType !== "video")) {
        socket.emit("call_error", { callId: data?.callId, message: "Invalid call request" });
        return;
      }

      if (calls.busyUserIds().has(userId)) {
        socket.emit("call_error", { callId, message: "You are already in a call" });
        return;
      }

      const { targetIds, isGroup, groupId, groupName } = await resolveTargets(ctx, data);

      const busy = calls.busyUserIds();
      const candidates = targetIds.filter((targetId) => !busy.has(targetId));
      const onlineFlags = await Promise.all(candidates.map((id) => presence.isUserOnline(id)));
      const onlineTargetIds = candidates.filter((_id, index) => onlineFlags[index]);

      if (onlineTargetIds.length === 0) {
        socket.emit("call_unavailable", {
          callId,
          message: isGroup
            ? "No other group members are available right now."
            : "This person is unavailable right now.",
        });
        return;
      }

      const targetUsers = await User.find({ _id: { $in: onlineTargetIds } }).select("name").lean();
      const targetNameById = new Map(
        targetUsers.map((targetUser) => [targetUser._id.toString(), targetUser.name ?? ""])
      );

      const call: ActiveCallSession = {
        callId,
        callType,
        isGroup,
        groupId,
        groupName,
        callerId: userId,
        participants: new Map([[userId, userName]]),
        participantSockets: new Map([[userId, socket.id]]),
        invitees: new Map(
          onlineTargetIds.map((targetId) => [targetId, targetNameById.get(targetId) ?? ""])
        ),
        createdAt: Date.now(),
      };
      calls.activeCalls.set(callId, call);

      const callerUser = await User.findById(userId).select("name profileImage").lean();

      const invitePayload = {
        callId,
        callType,
        isGroup,
        groupId,
        groupName,
        callerId: userId,
        callerName: userName,
        callerImage: callerUser?.profileImage ?? null,
      };
      onlineTargetIds.forEach((targetId) => io.to(targetId).emit("call_incoming", invitePayload));

      socket.emit("call_created", {
        callId,
        callType,
        isGroup,
        groupId,
        groupName,
        participants: [{ userId, name: userName }],
      });
    } catch (error) {
      if (error instanceof CallRequestError) {
        // Only thrown after the call id was validated as a non-blank string.
        socket.emit("call_error", { callId: data.callId.trim(), message: error.message });
        return;
      }
      console.error("call_start error:", error);
      socket.emit("call_error", {
        callId: data?.callId,
        message: error instanceof Error ? error.message : "Failed to start call",
      });
    }
  });
};
