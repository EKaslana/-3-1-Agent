import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Sparkles,
  Copy,
  Check,
  Wand2,
  Tag,
  TrendingUp,
  Lightbulb,
  RefreshCw,
} from "lucide-react";
import {
  niches,
  type Niche,
  type GenerateResponse,
  type TopicCard,
} from "@shared/schema";

const NICHE_EMOJI: Record<Niche, string> = {
  美妆护肤: "💄",
  穿搭时尚: "👗",
  美食探店: "🍜",
  旅行生活: "✈️",
};

const PERSONA_EXAMPLES: Record<Niche, string> = {
  美妆护肤: "黄黑皮 / 油痘肌 / 北京通勤打工人 / 学生党预算",
  穿搭时尚: "155小个子 / 微胖梨形 / 千金风爱好者 / 月薪 8k",
  美食探店: "上海打工人 / 不爱排队 / 偏爱小众私房菜 / 人均 200 内",
  旅行生活: "30+ 已婚 / 喜欢小众秘境 / 不爱网红打卡 / 一次三天",
};

function NicheChip({
  niche,
  selected,
  onClick,
}: {
  niche: Niche;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={`button-niche-${niche}`}
      className={`hover-elevate active-elevate-2 flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-foreground"
      }`}
    >
      <span className="text-base">{NICHE_EMOJI[niche]}</span>
      <span className="font-medium">{niche}</span>
    </button>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast({ title: `${label} 已复制`, duration: 1500 });
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast({ title: "复制失败，请手动选中", variant: "destructive" });
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={onCopy}
      data-testid={`button-copy-${label}`}
      className="h-7 gap-1 px-2 text-xs"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "已复制" : "复制"}
    </Button>
  );
}

function CardItem({ card, index }: { card: TopicCard; index: number }) {
  const isWild = card.kind === "wildcard";
  const allText = `【标题】${card.title}\n\n【首段】${card.hook}\n\n【标签】${card.tags.join(" ")}\n\n【对标】${card.reference}`;

  return (
    <Card
      data-testid={`card-topic-${index}`}
      className={`relative overflow-hidden border ${
        isWild
          ? "border-primary/40 bg-gradient-to-br from-accent/40 via-card to-card"
          : "bg-card"
      }`}
    >
      <div className="flex items-center justify-between border-b border-card-border px-5 py-3">
        <div className="flex items-center gap-2">
          <span
            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
              isWild
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground"
            }`}
          >
            {isWild ? "⚡" : index + 1}
          </span>
          <span className="text-sm font-medium text-foreground" data-testid={`text-angle-${index}`}>
            {card.angle}
          </span>
        </div>
        <Badge
          variant={isWild ? "default" : "secondary"}
          className="text-[10px] tracking-wide"
        >
          {isWild ? "反向选题" : "常规选题"}
        </Badge>
      </div>

      <CardContent className="space-y-4 p-5">
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <TrendingUp className="h-3 w-3" /> 标题
            </span>
            <CopyButton text={card.title} label="标题" />
          </div>
          <p
            className="text-base font-semibold leading-snug text-foreground"
            data-testid={`text-title-${index}`}
          >
            {card.title}
          </p>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <Wand2 className="h-3 w-3" /> 首段开头
            </span>
            <CopyButton text={card.hook} label="首段" />
          </div>
          <p
            className="rounded-md bg-muted/60 p-3 text-sm leading-relaxed text-foreground"
            data-testid={`text-hook-${index}`}
          >
            {card.hook}
          </p>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              <Tag className="h-3 w-3" /> 标签
            </span>
            <CopyButton text={card.tags.join(" ")} label="标签" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {card.tags.map((t, i) => (
              <span
                key={i}
                className="rounded-full border border-card-border bg-secondary px-2.5 py-0.5 text-xs text-secondary-foreground"
                data-testid={`text-tag-${index}-${i}`}
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <span className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <Lightbulb className="h-3 w-3" /> 对标方向
          </span>
          <p
            className="text-sm leading-relaxed text-muted-foreground"
            data-testid={`text-reference-${index}`}
          >
            {card.reference}
          </p>
        </div>

        <div className="rounded-md border border-dashed border-primary/30 bg-primary/5 p-3">
          <p className="text-xs leading-relaxed text-foreground">
            <span className="font-semibold text-primary">为什么适合你：</span>
            <span data-testid={`text-why-${index}`}>{card.why}</span>
          </p>
        </div>

        <div className="flex justify-end pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(allText);
            }}
            data-testid={`button-copy-all-${index}`}
            className="h-8 gap-1 text-xs"
          >
            <Copy className="h-3 w-3" /> 一键复制全部
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SkeletonCard() {
  return (
    <Card className="animate-pulse border bg-card">
      <div className="border-b border-card-border px-5 py-3">
        <div className="h-5 w-3/4 rounded bg-muted" />
      </div>
      <CardContent className="space-y-4 p-5">
        <div className="h-5 w-2/3 rounded bg-muted" />
        <div className="h-16 rounded bg-muted/70" />
        <div className="flex gap-1.5">
          <div className="h-5 w-14 rounded-full bg-muted" />
          <div className="h-5 w-16 rounded-full bg-muted" />
          <div className="h-5 w-12 rounded-full bg-muted" />
        </div>
        <div className="h-12 rounded bg-muted/60" />
      </CardContent>
    </Card>
  );
}

export default function Home() {
  const [niche, setNiche] = useState<Niche>("美妆护肤");
  const [persona, setPersona] = useState("");
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const { toast } = useToast();

  const mutation = useMutation({
    mutationFn: async (vars: { niche: Niche; persona: string }) => {
      const res = await apiRequest("POST", "/api/generate", vars);
      return (await res.json()) as GenerateResponse;
    },
    onSuccess: (data) => {
      setResult(data);
      setTimeout(() => {
        document
          .getElementById("results")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    },
    onError: (e: any) => {
      toast({
        title: "生成失败",
        description: e?.message ?? "请稍后再试",
        variant: "destructive",
      });
    },
  });

  const onSubmit = () => {
    if (persona.trim().length < 4) {
      toast({ title: "人设描述至少 4 个字", variant: "destructive" });
      return;
    }
    mutation.mutate({ niche, persona: persona.trim() });
  };

  const usePersonaExample = () => {
    setPersona(PERSONA_EXAMPLES[niche]);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold">小红书 3+1 选题 Agent</div>
              <div className="text-[11px] text-muted-foreground">
                每天 5 分钟搞定选题 / 角度 / 标题 / 首段
              </div>
            </div>
          </div>
          {result && (
            <div className="text-[11px] text-muted-foreground">
              本周热词截止 {result.hotwordsAt}
            </div>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-3xl px-5 pb-8 pt-10 md:pt-14">
        <div className="mb-8 text-center">
          <h1 className="mb-3 text-2xl font-bold leading-tight tracking-tight md:text-3xl">
            告别空泛与重复
            <br className="md:hidden" />
            <span className="text-primary"> · </span>
            一次拿到 3+1 选题卡片
          </h1>
          <p className="text-sm text-muted-foreground md:text-base">
            输入你的垂类方向 + 人设标签，AI 帮你生成 3 个常规选题 + 1 个反向选题，
            每张卡都有标题 / 首段 / 标签 / 对标。
          </p>
        </div>

        <Card className="border-card-border bg-card shadow-sm">
          <CardContent className="space-y-5 p-5 md:p-6">
            <div>
              <label className="mb-2 block text-sm font-medium">
                第 1 步 · 选你的垂类方向
              </label>
              <div className="flex flex-wrap gap-2">
                {niches.map((n) => (
                  <NicheChip
                    key={n}
                    niche={n}
                    selected={niche === n}
                    onClick={() => setNiche(n)}
                  />
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-sm font-medium">
                  第 2 步 · 描述你的人设
                </label>
                <button
                  type="button"
                  onClick={usePersonaExample}
                  data-testid="button-persona-example"
                  className="text-xs text-primary underline-offset-2 hover:underline"
                >
                  用示例填充
                </button>
              </div>
              <Textarea
                value={persona}
                onChange={(e) => setPersona(e.target.value)}
                placeholder={`例：${PERSONA_EXAMPLES[niche]}`}
                rows={3}
                maxLength={80}
                data-testid="input-persona"
                className="resize-none"
              />
              <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                <span>越具体越好：身材 / 肤质 / 城市 / 预算 / 风格偏好</span>
                <span data-testid="text-persona-count">{persona.length}/80</span>
              </div>
            </div>

            <Button
              type="button"
              size="lg"
              onClick={onSubmit}
              disabled={mutation.isPending || persona.trim().length < 4}
              data-testid="button-generate"
              className="w-full text-base font-semibold"
            >
              {mutation.isPending ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  AI 正在为你生成 3+1 选题…
                </>
              ) : (
                <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  生成 3+1 选题
                </>
              )}
            </Button>
            <p className="text-center text-[11px] text-muted-foreground">
              生成约需 10-20 秒 · 每周一更新一次站内热词库
            </p>
          </CardContent>
        </Card>
      </section>

      <section id="results" className="mx-auto max-w-5xl px-5 pb-20">
        {mutation.isPending && (
          <div className="grid gap-4 md:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}
        {result && !mutation.isPending && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">为你生成的选题卡片</h2>
                <p className="text-xs text-muted-foreground">
                  {NICHE_EMOJI[result.niche]} {result.niche} · 人设：{result.persona}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onSubmit}
                disabled={mutation.isPending}
                data-testid="button-regenerate"
                className="gap-1"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                再来一组
              </Button>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {result.cards.map((c, i) => (
                <CardItem key={c.id} card={c} index={i} />
              ))}
            </div>
          </>
        )}
        {!result && !mutation.isPending && (
          <div className="mx-auto mt-8 max-w-md rounded-xl border border-dashed border-card-border bg-card/50 p-8 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">
              填好上方两项，点击生成 — 4 张选题卡片直接出现在这里
            </p>
          </div>
        )}
      </section>

      <footer className="border-t border-border py-6 text-center text-[11px] text-muted-foreground">
        小红书 3+1 选题 Agent · 演示版 V1 · Built with Perplexity Computer
      </footer>
    </div>
  );
}
