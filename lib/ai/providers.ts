import { createOpenAI } from "@ai-sdk/openai";

const agnesProvider = createOpenAI({
  baseURL: "https://apihub.agnes-ai.com/v1",
  apiKey: process.env.OPENAI_API_KEY ?? "",
});

const longcatProvider = createOpenAI({
  baseURL: "https://api.longcat.chat/openai/v1",
  apiKey: process.env.LONGCAT_API_KEY ?? "",
});

export function getLanguageModel(modelId: string) {
  switch (modelId) {
    case "longcat-2.0":
      return longcatProvider.languageModel("LongCat-2.0");
    case "agnes-2.0-flash":
    default:
      return agnesProvider.languageModel("agnes-2.0-flash");
  }
}

export function getTitleModel() {
  return longcatProvider.languageModel("LongCat-2.0");
}