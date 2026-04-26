import type {
  AgentData,
  AiBlockKind,
  FlashcardItem,
  QuizQuestion,
} from "./ai-block-types";

export interface MockResolveContext {
  command: string;
  selectionText: string;
}

export interface MockResolution {
  kind: Exclude<AiBlockKind, "placeholder">;
  data: Record<string, any>;
}

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const explainHtml = (sel: string) => `
  <p>关于「<strong>${escapeHtml(sel) || "该内容"}</strong>」的讲解：</p>
  <ul>
    <li>核心思想是把<strong>关键概念</strong>解释清楚，并把它和你已经学过的内容连接起来。</li>
    <li>常见易错点是<em>把它当成万能锤</em>，记住它的适用边界。</li>
    <li>建议用一个最小例子上手感受。</li>
  </ul>
  <p class="text-medium-emphasis"><em>（这是 Phase 2 占位内容，Phase 3 会替换为后端真实流式输出）</em></p>
`.trim();

const summarizeHtml = (sel: string) => `
  <p><strong>一句话总结：</strong>${escapeHtml(sel) ? escapeHtml(sel).slice(0, 40) : "该内容"} 是关于…的核心阐述。</p>
  <p>三点要点：</p>
  <ol>
    <li>第一要点。</li>
    <li>第二要点。</li>
    <li>第三要点。</li>
  </ol>
`.trim();

const rewriteHtml = (sel: string) => `
  <p>改写版本：</p>
  <blockquote>${escapeHtml(sel) || "（请先选中要改写的文本）"}</blockquote>
  <p>语气更克制、结构更清晰、术语更准确。</p>
`.trim();

const continueHtml = () => `
  <p>承接上文继续展开：补充背景、给出例子、并指出与下一节的衔接点。</p>
  <p>（Phase 2 mock 占位）</p>
`.trim();

const askHtml = (sel: string) => `
  <p>关于「${escapeHtml(sel) || "该问题"}」的回答：</p>
  <p>这里会是 AI 的直接回答，Phase 3 接 WS 后是流式内容。</p>
`.trim();

const ragHtml = (sel: string) => `
  <p>知识库答案：</p>
  <p>${escapeHtml(sel) || "该问题"} 在课程资料中的相关说明大致是…</p>
  <p class="text-medium-emphasis"><em>引用：design-patterns.pdf · 第 12 页（Phase 4 接真正 RAG）</em></p>
`.trim();

const quizQuestions = (sel: string): QuizQuestion[] => [
  {
    question: `下列关于「${sel || "该主题"}」的描述，哪一项最准确？`,
    options: [
      "它定义对象之间的一对多依赖关系",
      "它是一种排序算法",
      "它只能用于前端框架",
      "它和 SQL 强相关",
    ],
    answer: 0,
    explanation: "教材定义：当主题状态变化时，所有观察者都会被通知。",
  },
  {
    question: "在该结构中，下列哪个角色负责发布事件？",
    options: ["Subject", "Observer", "Mediator", "Adapter"],
    answer: 0,
    explanation: "Subject 维护观察者列表并广播变更。",
  },
];

const flashcards = (sel: string): FlashcardItem[] => [
  {
    front: sel || "该概念是什么？",
    back: "用一句话回答：核心思想 + 适用场景 + 一个例子。",
  },
  {
    front: "和最相近的概念有什么区别？",
    back: "对比维度：意图、参与角色、耦合方向。",
  },
  {
    front: "什么时候不该用它？",
    back: "性能敏感、关系简单、生命周期不一致时不必硬上。",
  },
];

const agentData = (sel: string): AgentData => {
  const now = Date.now();
  return {
    task: sel ? `基于选区执行：${sel.slice(0, 20)}…` : "执行用户任务",
    currentPhase: "planning",
    history: [
      { phase: "created", message: "会话已创建", timestamp: now - 2400 },
      { phase: "starting", message: "Agent 启动", timestamp: now - 1800 },
      { phase: "planning", message: "正在规划步骤…", timestamp: now - 600 },
    ],
    awaitingPrompt: "",
    artifacts: [],
    finalAnswer: "",
    done: false,
  };
};

export function resolveMockBlock(ctx: MockResolveContext): MockResolution {
  const sel = ctx.selectionText || "";
  switch (ctx.command) {
    case "explain-selection":
      return { kind: "text", data: { html: explainHtml(sel) } };
    case "summarize-selection":
      return { kind: "text", data: { html: summarizeHtml(sel) } };
    case "rewrite-selection":
      return { kind: "text", data: { html: rewriteHtml(sel) } };
    case "continue-writing":
      return { kind: "text", data: { html: continueHtml() } };
    case "ask":
      return { kind: "text", data: { html: askHtml(sel) } };
    case "rag-query":
      return { kind: "text", data: { html: ragHtml(sel) } };
    case "generate-quiz":
      return { kind: "quiz", data: { questions: quizQuestions(sel) } };
    case "generate-flashcards":
      return { kind: "flashcard", data: { cards: flashcards(sel) } };
    case "do-task":
      return { kind: "agent", data: agentData(sel) };
    default:
      return { kind: "text", data: { html: askHtml(sel) } };
  }
}

export function mockAgentProgress(
  baseData: AgentData,
  step: number
): AgentData {
  const now = Date.now();
  const progressions = [
    { phase: "inspecting", message: "查阅相关资料 list_files、read_file…" },
    { phase: "delegating", message: "委派给 worker 执行子任务…" },
    {
      phase: "awaiting_user",
      message: "需要你确认任务方向。",
      awaitingPrompt: "我打算从概念→例子→反例的顺序展开，可以吗？",
    },
  ];
  const next = progressions[step] || null;
  if (!next) {
    return {
      ...baseData,
      currentPhase: "completed",
      finalAnswer: "任务已完成（Phase 2 mock）。",
      done: true,
      history: [
        ...(baseData.history || []),
        { phase: "completed", message: "任务结束", timestamp: now },
      ],
      artifacts: [
        {
          path: "hyperdocs/sample-output.md",
          title: "sample-output.md",
          summary: "Agent 生成的产物（mock）",
        },
      ],
    };
  }
  return {
    ...baseData,
    currentPhase: next.phase,
    awaitingPrompt: next.awaitingPrompt || "",
    history: [
      ...(baseData.history || []),
      { phase: next.phase, message: next.message, timestamp: now },
    ],
  };
}
