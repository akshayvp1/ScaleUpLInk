import type { Server, Socket } from "socket.io";
import type ChatService from "../services/chat/chatService";
import type GroupService from "../services/chat/groupService";
import type ConnectionService from "../services/connection/connectionService";
import type NotificationService from "../services/notification/notificationService";
import type { Presence } from "./presence";
import type { CallRegistry } from "./calls/callRegistry";

export type CallType = "audio" | "video";

export interface ActiveCallSession {
  callId: string;
  callType: CallType;
  isGroup: boolean;
  groupId?: string;
  groupName?: string;
  callerId: string;
  participants: Map<string, string>;
  /** userId → socket id the participant joined from (a user may have several tabs). */
  participantSockets: Map<string, string>;
  invitees: Map<string, string>;
  createdAt: number;
}

export interface SocketServices {
  chatService: ChatService;
  groupService: GroupService;
  connectionService: ConnectionService;
  notificationService: NotificationService;
}

/** Everything a per-connection handler module needs. */
export interface SocketContext extends SocketServices {
  io: Server;
  socket: Socket;
  userId: string;
  userName: string;
  presence: Presence;
  calls: CallRegistry;
}
