export const DEFAULT_CHAT_MODEL = "longcat-2.0";

export const titleModel = {
  description: "Fast model for title generation",
  id: "longcat-2.0",
  name: "LongCat 2.0",
  provider: "longcat",
};

export type ModelCapabilities = {
  tools: boolean;
  vision: boolean;
  reasoning: boolean;
};

export type ChatModel = {
  id: string;
  name: string;
  provider: string;
  description: string;
  reasoningEffort?: "none" | "minimal" | "low" | "medium" | "high";
};

export const chatModels: ChatModel[] = [
  {
    description: "Fast and capable model from LongCat",
    id: "longcat-2.0",
    name: "LongCat 2.0",
    provider: "longcat",
  },
  {
    description: "Fast and capable model",
    id: "agnes-2.0-flash",
    name: "Agnes 2.0 Flash",
    provider: "agnes-ai",
  },
];

export async function getCapabilities(): Promise<
  Record<string, ModelCapabilities>
> {
  return {
    "longcat-2.0": {
      reasoning: false,
      tools: false,
      vision: false,
    },
    "agnes-2.0-flash": {
      reasoning: false,
      tools: false,
      vision: false,
    },
  };
}

export const isDemo = false;

export type GatewayModelWithCapabilities = ChatModel & {
  capabilities: ModelCapabilities;
};

export function getActiveModels(): ChatModel[] {
  return chatModels;
}

export const allowedModelIds = new Set(chatModels.map((m) => m.id));

export const modelsByProvider = chatModels.reduce(
  (acc, model) => {
    if (!acc[model.provider]) {
      acc[model.provider] = [];
    }
    acc[model.provider].push(model);
    return acc;
  },
  {} as Record<string, ChatModel[]>
);

export type ModelAvailability = "healthy" | "impacted" | "unknown";

export async function getModelAvailability(
  _modelId: string
): Promise<ModelAvailability> {
  return "healthy";
}