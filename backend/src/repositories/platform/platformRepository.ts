import { injectable } from "tsyringe";
import { Types } from "mongoose";

import { IPlatformSettings, PlatformSettings, PlatformSettingsModel } from "../../models/platformSettingsModel";
import { ISubscriptionPlan, SubscriptionPlanModel } from "../../models/subscriptionPlanModel";
import { SubscriptionPaymentModel } from "../../models/subscriptionPaymentModel";

const SETTINGS_KEY = "global";

export type PlanInput = Pick<
  ISubscriptionPlan,
  "code" | "name" | "description" | "price" | "currency" | "durationDays" | "features" | "isActive" | "isFeatured" | "sortOrder"
>;

@injectable()
class PlatformRepository {
  async getSettings(): Promise<Partial<PlatformSettings> | null> {
    return PlatformSettingsModel.findOne({ key: SETTINGS_KEY }).lean<IPlatformSettings>();
  }

  async saveSettings(settings: PlatformSettings): Promise<void> {
    await PlatformSettingsModel.updateOne({ key: SETTINGS_KEY }, { $set: settings }, { upsert: true, runValidators: true });
  }

  async listPlans(activeOnly: boolean): Promise<ISubscriptionPlan[]> {
    return SubscriptionPlanModel.find(activeOnly ? { isActive: true } : {})
      .sort({ sortOrder: 1, price: 1 })
      .lean<ISubscriptionPlan[]>();
  }

  async countPlans(): Promise<number> {
    return SubscriptionPlanModel.estimatedDocumentCount();
  }

  async findPlanByCode(code: string): Promise<ISubscriptionPlan | null> {
    return SubscriptionPlanModel.findOne({ code }).lean<ISubscriptionPlan>();
  }

  async findPlanById(id: string): Promise<ISubscriptionPlan | null> {
    if (!Types.ObjectId.isValid(id)) return null;
    return SubscriptionPlanModel.findById(id).lean<ISubscriptionPlan>();
  }

  async createPlan(input: PlanInput): Promise<ISubscriptionPlan> {
    return SubscriptionPlanModel.create(input);
  }

  async insertPlans(inputs: PlanInput[]): Promise<void> {
    await SubscriptionPlanModel.insertMany(inputs);
  }

  async updatePlan(id: string, input: Partial<PlanInput>): Promise<ISubscriptionPlan | null> {
    return SubscriptionPlanModel.findByIdAndUpdate(id, { $set: input }, { new: true, runValidators: true }).lean<ISubscriptionPlan>();
  }

  async deletePlan(id: string): Promise<void> {
    await SubscriptionPlanModel.deleteOne({ _id: id });
  }

  async countPaymentsForPlan(code: string): Promise<number> {
    return SubscriptionPaymentModel.countDocuments({ plan: code });
  }
}

export default PlatformRepository;
