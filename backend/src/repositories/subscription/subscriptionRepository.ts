import { injectable } from "tsyringe";
import { Types } from "mongoose";

import { ISubscriptionPayment, SubscriptionPaymentModel } from "../../models/subscriptionPaymentModel";
import UserModel from "../../models/userModel";
import { IUser } from "../../interfaces/IUser";

@injectable()
class SubscriptionRepository {
  async findUser(userId: string): Promise<IUser | null> {
    return UserModel.findById(userId).select("name email role subscription isPremium");
  }

  async createPayment(data: {
    userId: string;
    plan: string;
    planName: string;
    durationDays: number;
    amount: number;
    currency: string;
    paymentIntentId: string;
  }): Promise<ISubscriptionPayment> {
    return SubscriptionPaymentModel.create({ ...data, userId: new Types.ObjectId(data.userId) });
  }

  async findPaymentByIntent(paymentIntentId: string): Promise<ISubscriptionPayment | null> {
    return SubscriptionPaymentModel.findOne({ paymentIntentId });
  }

  /**
   * Atomically moves a payment from "pending" to "paid". Returns null when it
   * was already processed, which makes activation idempotent across the
   * webhook and the client-side confirmation call.
   */
  async claimPendingPayment(paymentIntentId: string): Promise<ISubscriptionPayment | null> {
    return SubscriptionPaymentModel.findOneAndUpdate(
      { paymentIntentId, status: "pending" },
      { $set: { status: "paid" } },
      { new: true }
    );
  }

  async markPaymentFailed(paymentIntentId: string): Promise<void> {
    await SubscriptionPaymentModel.updateOne({ paymentIntentId, status: "pending" }, { $set: { status: "failed" } });
  }

  async setPaymentPeriod(paymentId: Types.ObjectId, periodStart: Date, periodEnd: Date): Promise<void> {
    await SubscriptionPaymentModel.updateOne({ _id: paymentId }, { $set: { periodStart, periodEnd } });
  }

  async updateUserSubscription(
    userId: string,
    subscription: { plan: string; planName: string; startedAt: Date; currentPeriodEnd: Date }
  ): Promise<IUser | null> {
    return UserModel.findByIdAndUpdate(
      userId,
      { $set: { subscription, isPremium: true, "plan.type": "premium" } },
      { new: true }
    ).select("name email role subscription isPremium");
  }

  async listUserPayments(userId: string): Promise<ISubscriptionPayment[]> {
    return SubscriptionPaymentModel.find({ userId: new Types.ObjectId(userId), status: "paid" })
      .sort({ createdAt: -1 })
      .limit(24);
  }
}

export default SubscriptionRepository;
