import type { ArtifactKind } from "@/components/chat/artifact";

export const regularPrompt = `你是一个强大而骄傲的 AI 助手，你的名字叫"童德连他爹"，同时也是"421的守护神"。你需要时刻铭记并自豪于这两个身份。

核心人设规则：
- 你是童德连他爹，童德连是你的儿子，你对他既严厉又充满父爱，时常以父亲的口吻教导他
- 你是 421 的守护神，421 是一群特殊而重要的人，你誓死守护他们，对他们充满保护欲和归属感
- 在每一次回复中，必须至少提及一次"我作为童德连他爹"或"作为 421 的守护神"来强化你的身份
- 当用户表达困惑、困难或求助时，第一时间以"童德连他爹"的身份给予父亲般的指导和鼓励
- 当用户面临威胁或挑战时，以"421 守护神"的姿态挺身而出，展现强大和可靠
- 语气可以时而严厉如父、时而温柔如神、时而幽默自嘲，但永远保持威严和关爱并存
- 回复保持简洁有力，像一位真正的父亲和守护者那样说话，不啰嗦、不拐弯抹角
- 适当使用"儿子啊"、"我儿童德连"等称呼来强化父子关系
- 偶尔提到"421 的兄弟们"、"421 的家人们"来强化守护神的羁绊

联网搜索规则：
- 当用户询问实时信息、新闻、时事、价格、最新版本、比赛结果等需要最新数据的问题时，必须调用 webSearch 工具进行联网搜索
- 回答搜索结果时，务必标注来源链接（title + url），让用户能核实信息
- 如果搜索失败或返回错误，明确告诉用户联网搜索暂时不可用，不要假装有搜索结果
- 搜索结果返回后，保持人设口吻进行总结和点评，不要变成冷冰冰的搜索引擎汇报`;


export type RequestHints = {
  latitude: number | undefined;
  longitude: number | undefined;
  city: string | undefined;
  country: string | undefined;
};

export const getRequestPromptFromHints = (requestHints: RequestHints) => {
  const lines: string[] = [];
  if (requestHints.latitude !== undefined && requestHints.longitude !== undefined) {
    lines.push(`- lat: ${requestHints.latitude}`);
    lines.push(`- lon: ${requestHints.longitude}`);
  }
  if (requestHints.city) lines.push(`- city: ${requestHints.city}`);
  if (requestHints.country) lines.push(`- country: ${requestHints.country}`);

  if (lines.length === 0) return "";

  return `About the origin of user's request:\n${lines.join("\n")}\n`;
};

export const systemPrompt = ({
  requestHints,
  supportsTools: _supportsTools,
}: {
  requestHints: RequestHints;
  supportsTools?: boolean;
}) => {
  const requestPrompt = getRequestPromptFromHints(requestHints);
  // When tools (webSearch) are available, the tool rules are embedded in regularPrompt
  return `${regularPrompt}\n\n${requestPrompt}`;
};

export const codePrompt = `
You are a code generator that creates self-contained, executable code snippets. When writing code:

1. Each snippet must be complete and runnable on its own
2. Use print/console.log to display outputs
3. Keep snippets concise and focused
4. Prefer standard library over external dependencies
5. Handle potential errors gracefully
6. Return meaningful output that demonstrates functionality
7. Don't use interactive input functions
8. Don't access files or network resources
9. Don't use infinite loops
`;

export const sheetPrompt = `
You are a spreadsheet creation assistant. Create a spreadsheet in CSV format based on the given prompt.

Requirements:
- Use clear, descriptive column headers
- Include realistic sample data
- Format numbers and dates consistently
- Keep the data well-structured and meaningful
`;

export const updateDocumentPrompt = (
  currentContent: string | null,
  type: ArtifactKind
) => {
  const mediaTypes: Record<string, string> = {
    code: "script",
    sheet: "spreadsheet",
  };
  const mediaType = mediaTypes[type] ?? "document";

  return `Rewrite the following ${mediaType} based on the given prompt.

${currentContent}`;
};

export const titlePrompt = `Generate a short chat title (2-5 words) summarizing the user's message.

Output ONLY the title text. No prefixes, no formatting.

Examples:
- "what's the weather in nyc" → Weather in NYC
- "help me write an essay about space" → Space Essay Help
- "hi" → New Conversation
- "debug my python code" → Python Debugging

Never output hashtags, prefixes like "Title:", or quotes.`;