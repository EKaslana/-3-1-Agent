# 小红书 3+1 选题 Agent

> 帮小红书腰部博主（1k–5w 粉）每天 5 分钟搞定选题、角度、标题、首段的 AI 教练。
> 告别空泛和重复 —— 输入垂类 + 人设，一键拿到 3 个常规选题 + 1 个反向选题。

**Live Demo**: 部署后填入公网 URL

---

## ✨ 这个 Agent 解决什么问题

腰部博主每天卡在「选题 + 角度」上的时间普遍 30+ 分钟。通用 LLM 输出有三大痛：

- **选题空泛** —— 不懂「美拉德」「多巴胺」「city walk」这类站内热词
- **角度雷同** —— 容易陷入个人模板，难跳出舒适区
- **标题不爆** —— 缺少对小红书首图 + 标题点击规律的判断

本 Agent 提供的三层价值：**站内热词压缩** × **人设到选题的风格迁移** × **爆款结构解构**。

## 🎯 输入输出

| | |
|---|---|
| **输入** | 垂类方向（4 选 1）+ 一句话人设标签（≤80 字） |
| **输出** | 4 张选题卡片：3 个常规 + 1 个反向，每张含「角度 / 标题 / 首段 / 标签 / 对标账号 / 为什么适合你」 |
| **使用时长** | 端到端 ≤5 分钟，命中率目标 ≥60% |

## 🧠 设计原则：3+1 结构

- **3 个常规** 走「安全感 × 高搜索」路线，给博主每日稳定产出
- **1 个反向** 走「反共识 / 跳出舒适区」路线，但不能离谱劝退
- 标题 ≤24 字，首段 ≤80 字（代码兜底截断），标签 5-8 个（混合大流量 + 精准）

## 🏗 架构：AI × 非 AI 严格切分

```
用户输入（垂类 + 人设）
        ↓
检索层（确定性，非 AI）
   · 站内热词库（120+ 词，分风格/场景/痛点/流行词四档）
   · 随机抽样 16 个热词作为本次 prompt 的上下文
        ↓
生成层（AI）
   · System prompt：小红书选题教练人设 + 7 条工作原则
   · Few-shot 示例：教模型口吻与 JSON 结构
   · LLM 调用 → JSON
        ↓
规范化层（确定性，非 AI）
   · JSON 容错解析（提取首个 { } 块兜底）
   · 字段长度截断（标题 24 / 首段 80 / 角度 40）
   · 标签格式化（自动加 #）
   · 失败重试 1 次
        ↓
输出（4 张卡片）
```

**这样切分的好处**：80% 流程是确定的（稳定）+ 20% 由 LLM 创意（有惊喜）；后续替换 LLM 不影响业务逻辑。

## 🛠 技术栈

| 层 | 选择 | 理由 |
|---|---|---|
| 前端 | React 18 + Vite + Tailwind CSS + shadcn/ui | 一把梭，无 SSR 复杂度 |
| 后端 | Express（同进程） | 前后端同仓库，无需独立 API 服务 |
| LLM | Anthropic Claude Sonnet 4.6 | 中文长上下文 + JSON 输出稳定 |
| 部署 | 静态 + 后端代理（S3 + 沙箱） | 一键部署 |

## 📁 项目结构

```
xhs-agent/
├── client/                    # 前端
│   ├── src/
│   │   ├── pages/home.tsx     # 主页（输入 → 4 张卡片）
│   │   ├── App.tsx            # 路由
│   │   └── index.css          # 小红书原生暖色调主题
│   └── index.html
├── server/                    # 后端
│   ├── routes.ts              # /api/generate · 主接口
│   ├── hotwords.ts            # 站内热词库（120+ 词）
│   └── index.ts               # Express 启动
├── shared/
│   └── schema.ts              # 前后端共享类型 + Zod 校验
└── package.json
```

## 🚀 本地运行

### 前置要求

- Node.js 18+
- 一个 Anthropic API key（或自行替换为 DeepSeek / OpenAI）

### 启动

```bash
# 1. 安装依赖
npm install

# 2. 配置环境变量
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env

# 3. 启动开发服务器
npm run dev
# 打开 http://localhost:5000
```

### 生产构建

```bash
npm run build
NODE_ENV=production node dist/index.cjs
```

## 🔑 接入其它 LLM

`server/routes.ts` 中 `callLLM()` 是唯一的 LLM 调用点，把 Anthropic 换成 DeepSeek / OpenAI 只需改这一处：

```ts
// 当前 Anthropic 实现
const resp = await anthropic.messages.create({
  model: "claude_sonnet_4_6",
  max_tokens: 2048,
  system,
  messages: [{ role: "user", content: user }],
});
const text = resp.content.map(b => b.type === "text" ? b.text : "").join("");
```

只要返回字符串文本，后续 JSON 解析与规范化流程都通用。

## 🗺 Roadmap

### V1（已发布 · MVP）
- [x] 4 个垂类（美妆护肤 / 穿搭时尚 / 美食探店 / 旅行生活）
- [x] 3+1 结构生成
- [x] 一键复制（标题 / 首段 / 标签 / 整张卡）
- [x] 移动端适配
- [x] 热词库每周一手动更新

### V1.1（第一周迭代）
- [ ] 收集 5 个真实博主试用反馈
- [ ] 锁定深挖（Lock & Dig：基于某张卡片继续生成同主题变体）

### V2
- [ ] 热词库自动更新（爬取 + 频次统计）
- [ ] 自定义对标账号
- [ ] 历史选题记忆 + 去重

## 📊 砍掉的功能（PRD 决策）

为了 48 小时跑通 MVP，以下功能被推迟到 V2：
- 锁定深挖
- 热词实时更新
- 对标账号自定义
- 抖音 / 即刻多平台
- 素人 / 头部博主适配

## 🙏 致谢

- 设计参考：小红书 App 原生 UI / 暖米色 + 小红书红 (#FF2442)
- 站内热词来源：2026 Q2 公开爆款笔记调研

---

_由 [Perplexity Computer](https://www.perplexity.ai) 协助构建 · Demo 项目，仅供学习与演示_
