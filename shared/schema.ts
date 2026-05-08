import { z } from "zod";

// 小红书 3+1 选题 Agent · 数据契约
// V1 不持久化，仅作为前后端共享类型

export const niches = ["美妆护肤", "穿搭时尚", "美食探店", "旅行生活"] as const;
export type Niche = (typeof niches)[number];

export const generateRequestSchema = z.object({
  niche: z.enum(niches, { errorMap: () => ({ message: "请选择一个垂类方向" }) }),
  persona: z
    .string()
    .min(4, "人设描述至少 4 个字")
    .max(80, "人设描述请控制在 80 字以内"),
});

export type GenerateRequest = z.infer<typeof generateRequestSchema>;

export interface TopicCard {
  id: string;
  kind: "regular" | "wildcard"; // 3 个 regular + 1 个 wildcard
  angle: string; // 角度一句话（如「成分党 + 通勤五分钟」）
  title: string; // 小红书标题（≤ 24 字，建议带数字 / 钩子）
  hook: string; // 首段开头（≤ 80 字）
  tags: string[]; // 5-8 个站内标签
  reference: string; // 对标账号 / 爆款方向（一句话）
  why: string; // 为什么这个选题适合你的人设
}

export interface GenerateResponse {
  niche: Niche;
  persona: string;
  cards: TopicCard[]; // 长度 = 4
  hotwordsAt: string; // 热词库更新日期
}
