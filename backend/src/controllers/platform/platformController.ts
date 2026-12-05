import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import SettingsService from "../../services/platform/settingsService";
import SubscriptionService from "../../services/subscription/subscriptionService";
import AiService from "../../services/ai/aiService";
import { isAiConfigured, aiModel, aiProviderName } from "../../config/ai";

@injectable()
class PlatformController {
  constructor(
    @inject("SettingsService") private readonly settingsService: SettingsService,
    @inject("SubscriptionService") private readonly subscriptionService: SubscriptionService,
    @inject("AiService") private readonly aiService: AiService
  ) {}

  /** GET /api/shared/settings — public, cached by the client. */
  getPublicSettings = async (_req: Request, res: Response): Promise<void> => {
    res.set("Cache-Control", "public, max-age=30");
    res.status(200).json({ data: await this.settingsService.getPublicSettings(isAiConfigured()) });
  };

  /** GET /api/shared/plans — active plans, also shown on the public pricing page. */
  getPublicPlans = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.subscriptionService.getPlans() });
  };

  // ----------------------------------------------------------------- admin

  getAdminSettings = async (_req: Request, res: Response): Promise<void> => {
    const [settings, aiRequestsToday] = await Promise.all([
      this.settingsService.getSettings(),
      this.aiService.getTodayTotal(),
    ]);
    res.status(200).json({
      data: settings,
      meta: { ai: { configured: isAiConfigured(), model: isAiConfigured() ? aiModel : null, provider: isAiConfigured() ? aiProviderName : null, requestsToday: aiRequestsToday } },
    });
  };

  updateSettings = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ message: "Settings saved", data: await this.settingsService.updateSettings(req.body) });
  };

  listPlans = async (_req: Request, res: Response): Promise<void> => {
    res.status(200).json({ data: await this.subscriptionService.listAllPlans() });
  };

  createPlan = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json({ message: "Plan created", data: await this.subscriptionService.createPlan(req.body) });
  };

  updatePlan = async (req: Request, res: Response): Promise<void> => {
    const plan = await this.subscriptionService.updatePlan(String(req.params.planId), req.body);
    res.status(200).json({ message: "Plan updated", data: plan });
  };

  deletePlan = async (req: Request, res: Response): Promise<void> => {
    const { archived } = await this.subscriptionService.deletePlan(String(req.params.planId));
    res.status(200).json({
      message: archived ? "Plan has existing subscribers, so it was archived instead of deleted" : "Plan deleted",
      archived,
    });
  };
}

export default PlatformController;
