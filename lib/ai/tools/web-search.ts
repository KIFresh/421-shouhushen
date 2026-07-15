import { tool } from "ai";
import { z } from "zod";

type SearchResult = {
  title: string;
  url: string;
  content: string;
};

type TavilyResponse = {
  results?: Array<{
    title: string;
    url: string;
    content: string;
  }>;
  detail?: {
    error: string;
  };
};

export const webSearch = tool({
  description:
    "Search the web for real-time or recent information. Use this when the user asks about news, current events, prices, latest versions, or anything that requires up-to-date data beyond your knowledge cutoff.",
  execute: async ({ query, maxResults }): Promise<{ results: SearchResult[]; error?: string }> => {
    const apiKey = process.env.TAVILY_API_KEY;

    if (!apiKey) {
      return {
        results: [],
        error:
          "联网搜索功能未配置。请设置 TAVILY_API_KEY 环境变量（可从 https://app.tavily.com 获取免费 API key）。",
      };
    }

    try {
      const response = await fetch("https://api.tavily.com/search", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          max_results: maxResults ?? 5,
          search_depth: "basic",
          include_answer: false,
          include_raw_content: false,
          include_images: false,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as TavilyResponse;
        return {
          results: [],
          error: body.detail?.error ?? `搜索请求失败 (HTTP ${response.status})`,
        };
      }

      const data = (await response.json()) as TavilyResponse;

      if (!data.results || data.results.length === 0) {
        return {
          results: [],
          error: "未找到相关搜索结果，请尝试更精确的查询。",
        };
      }

      return {
        results: data.results.map((r) => ({
          title: r.title,
          url: r.url,
          content: r.content,
        })),
      };
    } catch {
      return {
        results: [],
        error: "联网搜索请求异常，请稍后重试。",
      };
    }
  },
  inputSchema: z.object({
    query: z.string().describe("The search query to look up on the web"),
    maxResults: z
      .number()
      .min(1)
      .max(10)
      .optional()
      .describe("Maximum number of search results to return (default 5, max 10)"),
  }),
});