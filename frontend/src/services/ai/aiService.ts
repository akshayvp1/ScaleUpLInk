import { api } from "../../utils/axiosInterceptor";

export type AiTone = "professional" | "friendly" | "inspiring" | "concise" | "bold";
export const AI_TONES: AiTone[] = ["professional", "friendly", "inspiring", "concise", "bold"];

export interface AssistantTurn {
  role: "user" | "assistant";
  content: string;
}

export type AiFeature = "assistant" | "postWriter" | "smartReplies" | "eventWriter" | "profileWriter";

/** Calls the backend AI endpoints. The API key never reaches the browser. */
const aiService = {
  async usage(): Promise<{ used: number; limit: number }> {
    const { data } = await api.shared.get("/ai/usage");
    return data;
  },

  async ask(messages: AssistantTurn[]): Promise<string> {
    const { data } = await api.shared.post("/ai/assistant", { messages });
    return data.reply as string;
  },

  async writePost(input: { prompt?: string; draft?: string; tone?: AiTone }): Promise<string> {
    const { data } = await api.shared.post("/ai/post", input);
    return data.text as string;
  },

  async writeEventDescription(input: { title: string; type?: string; city?: string; notes?: string }): Promise<string> {
    const { data } = await api.shared.post("/ai/event-description", input);
    return data.text as string;
  },

  async writeBio(input: { notes?: string; draft?: string }): Promise<string> {
    const { data } = await api.shared.post("/ai/bio", input);
    return data.text as string;
  },

  async smartReplies(messages: Array<{ fromMe: boolean; text: string }>, signal?: AbortSignal): Promise<string[]> {
    const { data } = await api.shared.post("/ai/smart-replies", { messages }, { signal });
    return Array.isArray(data.replies) ? (data.replies as string[]) : [];
  },
};

export default aiService;
