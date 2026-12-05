import { Server, Socket } from "socket.io";
import { container } from "tsyringe";
import ChatService from "../services/chat/chatService";
import GroupService from "../services/chat/groupService";
import ConnectionService from "../services/connection/connectionService";
import NotificationService from "../services/notification/notificationService";
import { authenticateSocket } from "./authenticate";
import { createPresence } from "./presence";
import { createCallRegistry } from "./calls/callRegistry";
import { registerCallStartHandler } from "./calls/callStartHandler";
import { registerCallLifecycleHandlers } from "./calls/callLifecycleHandlers";
import { registerWebrtcRelay } from "./calls/webrtcRelay";
import { registerChatHandlers } from "./handlers/chatHandlers";
import { registerGroupRooms } from "./handlers/groupRooms";
import { registerGroupHandlers } from "./handlers/groupHandlers";
import { registerDisconnectHandler } from "./handlers/disconnectHandler";
import type { SocketContext } from "./types";

export type { ActiveCallSession, CallType } from "./types";

export const initializeSocket = (io: Server) => {
  const presence = createPresence();
  const calls = createCallRegistry(io);

  io.on("connection", async (socket: Socket) => {
    const identity = await authenticateSocket(socket);
    if (!identity) return;

    const { userId } = identity;
    const ctx: SocketContext = {
      io,
      socket,
      ...identity,
      chatService: container.resolve(ChatService),
      groupService: container.resolve(GroupService),
      connectionService: container.resolve(ConnectionService),
      notificationService: container.resolve(NotificationService),
      presence,
      calls,
    };

    // Join the personal room before advertising the user as online so an
    // incoming call cannot be emitted to a room the socket has not joined yet.
    socket.join(userId);
    presence.markUserOnline(userId);
    io.emit("user_status", { userId, online: true, lastSeen: null });

    // Redis presence and group room joins are best-effort and run in the
    // background, so they never delay the handler registrations below.
    const presenceHeartbeat = presence.persistOnline(userId, socket.id);
    registerGroupRooms(ctx);

    socket.on("get_online_users", async () => {
      socket.emit("online_users", await presence.getOnlineUserIds());
    });

    registerChatHandlers(ctx);
    registerGroupHandlers(ctx);
    registerCallStartHandler(ctx);
    registerCallLifecycleHandlers(ctx);
    registerWebrtcRelay(ctx);
    registerDisconnectHandler(ctx, presenceHeartbeat);
  });
};
