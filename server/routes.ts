import type { Express } from "express";
import type { Server } from "node:http";
import Anthropic from "@anthropic-ai/sdk";
import {
  generateRequestSchema,
  type GenerateResponse,
  type TopicCard,
} from "../shared/schema";
import { sampleHotwords, HOTWORDS_UPDATED_AT } from "./hotwords";

const anthropic = new Anthropic();

// Few-shot 示例：教模型小红书的语境与口吻
const FEW_SHOT_EXAMPLE = `示例（垂类：美妆护肤，人设：黄黑皮 / 油痘肌 / 北京通勤打工人）
{
  "cards": [
    {
      "kind": "regular",
      "angle": "通勤五分钟妆 × 黄黑皮显白",
      "title": "黄黑皮打工人｜地铁上也能搞定的5分钟显白妆",
      "hook": "每天迟到5分钟的我，硬是把通勤路上的地铁变成了梳妆台。今天这套5分钟显白妆，被同事追着问3次。",
      "tags": ["#通勤妆", "#黄黑皮逆袭", "#5分钟出门", "#显白", "#油皮亲妈", "#打工人妆容"],
      "reference": "对标@程十安 的「化妆步骤拆解」+ 实拍前后对比的爆款结构",
      "why": "你的黄黑皮 + 通勤场景刚好踩中两个高搜索词，5 分钟限制天然形成钩子"
    }
  ]
}`;

function buildSystemPrompt() {
  return `你是一位资深的小红书内容选题教练，专门服务 1k-5w 粉的腰部博主。

你的工作原则：
1. 必须使用小红书站内真实存在的热词、句式和口吻（如「闭眼入」「yyds」「踩雷预警」「氛围感拉满」「黄黑皮逆袭」）。
2. 标题必须有钩子：数字 / 反差 / 痛点 / 身份标签，控制在 24 字以内，可用「｜」分隔。
3. 首段开头≤80 字，必须有场景感，禁止「大家好今天分享」这类废话开头。
4. 每张卡片都要解释「为什么这个选题适合 TA 的人设」，要具体到关键词。
5. 3 个 regular 卡片走「安全感 × 高搜索」路线；1 个 wildcard 卡片走「反向 / 反共识 / 跳出舒适区」路线，但不能离谱劝退。
6. 标签 5-8 个，混合大标签（高流量）+ 小标签（精准）。
7. 4 张卡片之间角度必须明显差异化，禁止换汤不换药。

你只输出严格合法的 JSON，不输出任何 JSON 之外的文字、解释、markdown 代码块。`;
}

function buildUserPrompt(niche: string, persona: string) {
  const hotwords = sampleHotwords(niche as any, 4);
  return `垂类方向：${niche}
博主人设：${persona}

本周可用站内热词（请挑选 6-10 个融入卡片）：
${hotwords.join("、")}

任务：
为这位博主生成 4 张选题卡片：3 张 regular + 1 张 wildcard。

${FEW_SHOT_EXAMPLE}

按照上面示例的 JSON 结构返回，cards 数组长度必须为 4，依次是：3 个 regular 后跟 1 个 wildcard。
每张卡片字段：kind, angle, title, hook, tags(数组), reference, why。
直接返回 JSON 对象，不要 markdown 代码块。`;
}

function clamp(s: string, max: number): string {
  if (!s) return "";
  const t = s.trim();
  return t.length <= max ? t : t.slice(0, max);
}

function normalizeCards(rawCards: any[]): TopicCard[] {
  const out: TopicCard[] = [];
  rawCards.slice(0, 4).forEach((c, i) => {
    const expectedKind = i < 3 ? "regular" : "wildcard";
    out.push({
      id: `card-${Date.now()}-${i}`,
      kind: expectedKind,
      angle: clamp(String(c.angle ?? ""), 40),
      title: clamp(String(c.title ?? ""), 24),
      hook: clamp(String(c.hook ?? ""), 80),
      tags: Array.isArray(c.tags)
        ? c.tags.slice(0, 8).map((t: any) => {
            const s = String(t).trim();
            return s.startsWith("#") ? s : `#${s}`;
          })
        : [],
      reference: clamp(String(c.reference ?? ""), 80),
      why: clamp(String(c.why ?? ""), 80),
    });
  });
  return out;
}

function tryParseJSON(text: string): any | null {
  if (!text) return null;
  const stripped = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(stripped);
  } catch {}
  const m = stripped.match(/\{[\s\S]*\}/);
  if (m) {
    try {
      return JSON.parse(m[0]);
    } catch {}
  }
  return null;
}

async function callLLM(niche: string, persona: string): Promise<TopicCard[]> {
  const system = buildSystemPrompt();
  const user = buildUserPrompt(niche, persona);

  const resp = await anthropic.messages.create({
    model: "claude_sonnet_4_6",
    max_tokens: 2048,
    system,
    messages: [{ role: "user", content: user }],
  });

  const text = resp.content
    .map((b: any) => (b.type === "text" ? b.text : ""))
    .join("");
  const parsed = tryParseJSON(text);
  if (!parsed || !Array.isArray(parsed.cards)) {
    throw new Error("LLM 返回的不是合法 JSON");
  }
  const cards = normalizeCards(parsed.cards);
  if (cards.length !== 4) {
    throw new Error(`期望 4 张卡片，实际 ${cards.length} 张`);
  }
  return cards;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, hotwordsAt: HOTWORDS_UPDATED_AT });
  });

  app.post("/api/generate", async (req, res) => {
    const parsed = generateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "参数错误",
      });
    }
    const { niche, persona } = parsed.data;

    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const cards = await callLLM(niche, persona);
        const response: GenerateResponse = {
          niche,
          persona,
          cards,
          hotwordsAt: HOTWORDS_UPDATED_AT,
        };
        return res.json(response);
      } catch (e) {
        lastErr = e;
        console.warn(`[generate] attempt ${attempt + 1} failed:`, e);
      }
    }
    console.error("[generate] all attempts failed:", lastErr);
    return res.status(500).json({
      error: "选题生成失败，请稍后再试",
      detail: lastErr instanceof Error ? lastErr.message : String(lastErr),
    });
  });

  return httpServer;
}
