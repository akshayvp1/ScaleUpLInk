import { Request, Response } from "express";
import { inject, injectable } from "tsyringe";

import AiService from "../../services/ai/aiService";
import { AuthError, AuthErrorCode } from "../../utils/error";

const requireUserId = (req: Request): string => {
  const id = req.user?.id;
  if (!id) throw new AuthError(AuthErrorCode.UNAUTHENTICATED);
  return id;
};

@injectable()
class AiController {
  constructor(@inject("AiService") private readonly aiService: AiService) {}

  usage = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json(await this.aiService.getUsage(requireUserId(req)));
  };

  assistant = async (req: Request, res: Response): Promise<void> => {
    const reply = await this.aiService.assistant(requireUserId(req), req.body?.messages);
    res.status(200).json({ reply });
  };

  writePost = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ text: await this.aiService.writePost(requireUserId(req), req.body ?? {}) });
  };

  writeEventDescription = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ text: await this.aiService.writeEventDescription(requireUserId(req), req.body ?? {}) });
  };

  writeBio = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ text: await this.aiService.writeBio(requireUserId(req), req.body ?? {}) });
  };

  smartReplies = async (req: Request, res: Response): Promise<void> => {
    res.status(200).json({ replies: await this.aiService.smartReplies(requireUserId(req), req.body ?? {}) });
  };
}

export default AiController;
