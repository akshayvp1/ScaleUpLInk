import { injectable } from "tsyringe";
import { Types } from "mongoose";

import ConnectionModel from "../../models/connectionModel";
import UserModel from "../../models/userModel";
import { IConnection, ConnectionStatus } from "../../interfaces/IConnection";
import { IConnectionRepository } from "./interface/IConnectionRepository";

const USER_SUMMARY_FIELDS = "name username profileImage profession role";

/** Matches the single connection document between two users, in either direction. */
const betweenFilter = (userA: string, userB: string) => {
  const a = new Types.ObjectId(userA);
  const b = new Types.ObjectId(userB);
  return {
    $or: [
      { requester: a, recipient: b },
      { requester: b, recipient: a },
    ],
  };
};

const involvingFilter = (userId: string) => {
  const id = new Types.ObjectId(userId);
  return { $or: [{ requester: id }, { recipient: id }] };
};

@injectable()
class ConnectionRepository implements IConnectionRepository {
  async findBetween(userA: string, userB: string): Promise<IConnection | null> {
    return ConnectionModel.findOne(betweenFilter(userA, userB));
  }

  async create(requesterId: string, recipientId: string): Promise<IConnection> {
    return ConnectionModel.create({
      requester: new Types.ObjectId(requesterId),
      recipient: new Types.ObjectId(recipientId),
      status: "pending",
    });
  }

  async findById(connectionId: string): Promise<IConnection | null> {
    return ConnectionModel.findById(connectionId);
  }

  async updateStatus(connectionId: string, status: ConnectionStatus): Promise<IConnection | null> {
    return ConnectionModel.findByIdAndUpdate(connectionId, { status }, { new: true });
  }

  async deleteById(connectionId: string): Promise<void> {
    await ConnectionModel.findByIdAndDelete(connectionId);
  }

  async deleteBetween(userA: string, userB: string): Promise<void> {
    await ConnectionModel.deleteOne(betweenFilter(userA, userB));
  }

  async getPendingForUser(userId: string): Promise<IConnection[]> {
    return ConnectionModel.find({ recipient: new Types.ObjectId(userId), status: "pending" })
      .populate("requester", USER_SUMMARY_FIELDS)
      .sort({ createdAt: -1 });
  }

  async getAcceptedConnections(userId: string): Promise<IConnection[]> {
    return ConnectionModel.find({ status: "accepted", ...involvingFilter(userId) })
      .populate("requester", USER_SUMMARY_FIELDS)
      .populate("recipient", USER_SUMMARY_FIELDS)
      .sort({ createdAt: -1 });
  }

  async getConnectedUserIds(userId: string): Promise<string[]> {
    const rows = await ConnectionModel.find({ status: "accepted", ...involvingFilter(userId) })
      .select("requester recipient")
      .lean();

    return rows.map((row) =>
      row.requester.toString() === userId ? row.recipient.toString() : row.requester.toString()
    );
  }

  async findAllBetween(userId: string, otherUserIds: string[]): Promise<IConnection[]> {
    if (!otherUserIds.length) return [];
    const id = new Types.ObjectId(userId);
    const others = otherUserIds.map((other) => new Types.ObjectId(other));
    return ConnectionModel.find({
      $or: [
        { requester: id, recipient: { $in: others } },
        { recipient: id, requester: { $in: others } },
      ],
    });
  }

  async countInvestorConnections(userId: string): Promise<number> {
    // Accepted connections in either direction + requests this user sent.
    // Incoming pending requests don't count until they are accepted.
    const id = new Types.ObjectId(userId);
    const rows = await ConnectionModel.find({
      $or: [
        { status: "accepted", requester: id },
        { status: "accepted", recipient: id },
        { status: "pending", requester: id },
      ],
    })
      .select("requester recipient")
      .lean();

    const otherIds = rows.map((row) =>
      row.requester.toString() === userId ? row.recipient : row.requester
    );
    if (!otherIds.length) return 0;

    return UserModel.countDocuments({ _id: { $in: otherIds }, role: "investor" });
  }
}

export default ConnectionRepository;
