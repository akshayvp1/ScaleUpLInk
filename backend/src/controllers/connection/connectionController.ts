import { Request, Response } from "express";
import { injectable, inject } from "tsyringe";
import ConnectionService from "../../services/connection/connectionService";
import NotificationService from "../../services/notification/notificationService";
import {
  AuthenticatedRequest,
  handleConnectionAction,
  requireString,
  requireUserId,
} from "./connectionHttp";

@injectable()
class ConnectionController {
  constructor(
    @inject("ConnectionService")
    private readonly connectionService: ConnectionService,
    @inject("NotificationService")
    private readonly notificationService: NotificationService
  ) {}

  async sendRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "sendRequest",
      "An error occurred while sending the connection request",
      async () => {
        const { userId: rawRecipientId } = req.body;
        const requesterId = requireUserId(req);
        const recipientId = requireString(rawRecipientId, "userId is required");

        const connection = await this.connectionService.sendRequest(requesterId, recipientId);

        this.notificationService
          .notifyConnectionRequest(requesterId, recipientId, String(connection._id))
          .catch((err) => console.error("notifyConnectionRequest failed:", err));

        res.status(201).json({ message: "Connection request sent", data: connection });
      }
    );
  }

  async respondToRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "respondToRequest",
      "An error occurred while responding to the connection request",
      async () => {
        const { accept } = req.body as { accept?: unknown };
        const recipientId = requireUserId(req);
        const connectionId = requireString(req.params.connectionId, "Invalid connectionId");

        if (typeof accept !== "boolean") {
          res.status(400).json({ message: "accept must be a boolean" });
          return;
        }

        const connection = await this.connectionService.respondToRequest(
          connectionId,
          recipientId,
          accept
        );

        if (!connection) {
          res.status(404).json({ message: "Connection not found" });
          return;
        }

        if (accept) {
          const requesterId =
            typeof connection.requester === "object"
              ? String(connection.requester._id)
              : String(connection.requester);

          this.notificationService
            .notifyConnectionAccepted(recipientId, requesterId, String(connection._id))
            .catch((err) => console.error("notifyConnectionAccepted failed:", err));
        }

        res.status(200).json({
          message: accept ? "Connection request accepted" : "Connection request ignored",
          data: connection,
        });
      }
    );
  }

  async cancelRequest(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "cancelRequest",
      "An error occurred while cancelling the request",
      async () => {
        const requesterId = requireUserId(req);
        const connectionId = requireString(req.params.connectionId, "Invalid connectionId");

        await this.connectionService.cancelRequest(connectionId, requesterId);

        res.status(200).json({ message: "Connection request cancelled" });
      }
    );
  }

  async removeConnection(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "removeConnection",
      "An error occurred while removing the connection",
      async () => {
        const userId = requireUserId(req);
        const otherUserId = requireString(req.params.userId, "userId is required");

        await this.connectionService.removeConnection(userId, otherUserId);

        res.status(200).json({ message: "Connection removed" });
      }
    );
  }

  async getStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "getStatus",
      "An error occurred while fetching connection status",
      async () => {
        const userId = requireUserId(req);
        const otherUserId = requireString(req.params.userId, "userId is required");

        const status = await this.connectionService.getStatus(userId, otherUserId);

        res.status(200).json({ data: status });
      }
    );
  }

  async getPendingRequests(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "getPendingRequests",
      "An error occurred while fetching pending requests",
      async () => {
        const requests = await this.connectionService.getPendingRequests(requireUserId(req));

        res.status(200).json({ data: requests });
      }
    );
  }

  async getConnectionsForUser(req: Request, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "getConnectionsForUser",
      "An error occurred while fetching connections",
      async () => {
        const userId = requireString(req.params.userId, "userId is required");
        const connections = await this.connectionService.getConnections(userId);

        res.status(200).json({ data: connections });
      }
    );
  }

  async getConnections(req: AuthenticatedRequest, res: Response): Promise<void> {
    await handleConnectionAction(
      res,
      "getConnections",
      "An error occurred while fetching connections",
      async () => {
        const connections = await this.connectionService.getConnections(requireUserId(req));

        res.status(200).json({ data: connections });
      }
    );
  }
}

export default ConnectionController;
