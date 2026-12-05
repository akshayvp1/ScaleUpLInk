import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import SubscriptionService from "../../services/subscription/subscriptionService";
import { AuthError, AuthErrorCode } from "../../utils/error";

const requireUserId = (req: Request): string => {
  const id = req.user?.id;
  if (!id) throw new AuthError(AuthErrorCode.UNAUTHENTICATED);
  return id;
};

@injectable()
class SubscriptionController {
  constructor(@inject("SubscriptionService") private readonly subscriptionService: SubscriptionService) {}

  /** GET /payments/subscription — available plans and the caller's current status. */
  getOverview = async (req: Request, res: Response): Promise<void> => {
    const userId = requireUserId(req);
    const [status, history] = await Promise.all([
      this.subscriptionService.getStatus(userId),
      this.subscriptionService.getHistory(userId),
    ]);
    res.status(200).json({ plans: await this.subscriptionService.getPlans(), status, history });
  };

  createIntent = async (req: Request, res: Response): Promise<void> => {
    const result = await this.subscriptionService.createPaymentIntent(requireUserId(req), req.body?.plan);
    res.status(200).json(result);
  };

  confirm = async (req: Request, res: Response): Promise<void> => {
    const status = await this.subscriptionService.confirmPayment(requireUserId(req), req.body?.paymentIntentId);
    res.status(200).json({ message: status.isActive ? "Subscription activated" : "Payment is still processing", status });
  };
}

export default SubscriptionController;
