"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Send,
  Users,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Wind,
  CloudRain,
  AudioWaveform,
  Moon,
  Coffee,
  Music2,
} from "lucide-react";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import { getAllPhilosophers, getPhilosopherById } from "@/lib/philosophy";
import { runCouncil } from "@/lib/council-client";
import type { Philosopher } from "@/data/philosophers";
import {
  createAmbient,
  AMBIENT_LABEL,
  type AmbientId,
} from "@/lib/ambient";
import {
  renderWithEmphasis,
  EMPHASIS_DEFAULT,
  EMPHASIS_IMMERSIVE,
} from "@/lib/render-emphasis";

type Part = {
  id: string;
  opening?: string;
  rebuttal?: string;
};
type Turn = {
  role: "user" | "council";
  id?: string;
  text?: string;          // 剧本开场系统消息复用
  /** 老结构兼容 —— 若存在,说明是单段 */
  partsFlat?: { id: string; text: string }[];
  parts?: Part[];          // 新结构:每位两段
  activeId?: string | null;
  activePhase?: "opening" | "rebuttal" | null;
};

const SCENE_BY_ID: Partial<Record<string, string>> = {
  socrates: "黄昏的雅典卫城广场,他赤脚站在石阶上,身后是泛着金光的神庙柱廊。",
  plato: "学院橄榄树下,他正与两位弟子低声讨论——什么是「善」的形式。",
  nietzsche:
    "瑞士山间的阿尔卑斯旅馆,雨打在窗上,他独自坐在壁炉前,雪茄已经熄了。",
  zhuangzi:
    "濮水之畔,秋风吹起他鬓边的散发。他正看一只蝴蝶飞过水面。",
  wangyangming:
    "贵州龙场,夜雨击石。他居于天然石棺之旁,默坐中宵。",
  laozi:
    "函谷关外的草亭,紫气东来。关令尹喜恭敬揖手,请他留下五千言。",
  kant:
    "柯尼斯堡的旧书桌,墙上贴着精确到分的时间表。他正以近乎强迫的笔迹写着。",
  kafka:
    "布拉格老城一座夜里不关灯的单身公寓,桌上是写了一半的公文。",
  rilke:
    "亚得里亚海边的杜伊诺城堡,海风冷而咸。他听见风穿过阳台的栏杆。",
};
function sceneFor(panel: Philosopher[]): string {
  const parts = panel
    .map((p) => (p as any).scene?.setting || SCENE_BY_ID[p.id])
    .filter(Boolean);
  return parts.join("  ");
}

/**
 * 单段发言气泡(立论 / 质询各用一次)。
 * 沉浸/普通两套配色,带头像朱砂光圈 + 三点跳动 + 『...』强调。
 */
function renderSpeakerBlock(
  p: Philosopher,
  text: string,
  active: boolean,
  phase: "opening" | "rebuttal",
  immersive: boolean
) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="relative shrink-0">
        {active && (
          <span
            aria-hidden
            className={
              "pointer-events-none absolute -inset-1 rounded-full animate-ping " +
              (immersive
                ? "bg-[#B8924B]/25"
                : "bg-vermilion/20")
            }
          />
        )}
        <div className={"relative " + (active ? "talking-council" : "")}>
          <PhilosopherAvatar p={p} size={active ? "sm" : "xs"} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        {/* 阶段小标签:立论 / 质询 */}
        <div className="mb-1 flex items-baseline gap-2">
          <span
            className={
              immersive
                ? "text-brush text-xs text-[#EFE6D2]"
                : "text-brush text-xs text-ink"
            }
          >
            {p.name}
          </span>
          <span
            className={
              "text-[10px] tracking-[0.3em] " +
              (immersive
                ? phase === "opening"
                  ? "text-[#B5A98A]"
                  : "text-[#B8924B]"
                : phase === "opening"
                ? "text-ink-mute"
                : "text-vermilion")
            }
          >
            · {phase === "opening" ? "立论" : "回应"}
          </span>
          {active && (
            <span
              className={
                "inline-flex items-center gap-1 text-[10px] tracking-[0.3em] " +
                (immersive ? "text-[#B8924B]" : "text-vermilion")
              }
            >
              <span
                className={
                  "inline-block h-1 w-1 animate-pulse rounded-full " +
                  (immersive ? "bg-[#B8924B]" : "bg-vermilion")
                }
              />
              发言中
            </span>
          )}
        </div>
        <div
          className={
            "relative max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-sm border px-4 py-2.5 text-sm leading-relaxed transition-colors " +
            (active
              ? immersive
                ? "border-[#B8924B]/50 bg-black/40 text-[#EFE6D2] shadow-[0_0_0_3px_rgba(184,146,75,0.08)]"
                : "border-vermilion/45 bg-paper text-ink shadow-[0_0_0_3px_rgba(177,74,59,0.08)]"
              : immersive
              ? "border-[#5E5028]/40 bg-black/30 text-[#B5A98A]"
              : "border-ink/10 bg-paper/80 text-ink-soft")
          }
        >
          {renderWithEmphasis(
            text,
            immersive ? EMPHASIS_IMMERSIVE : EMPHASIS_DEFAULT
          )}
          {active && !text && (
            <span
              aria-hidden
              className={
                "ml-1 inline-flex items-center gap-0.5 align-middle " +
                (immersive ? "text-[#B8924B]" : "text-vermilion")
              }
            >
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function CouncilChat({ params }: { params: { ids: string | string[] } }) {
  const ids = useMemo(() => {
    const raw = Array.isArray(params.ids) ? params.ids.join("/") : params.ids;
    return raw
      .split(/[,/]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
  }, [params.ids]);
  const panel = useMemo(
    () =>
      ids
        .map((id) => getPhilosopherById(id))
        .filter((p): p is Philosopher => !!p),
    [ids]
  );

  const [hydrated, setHydrated] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // === 沉浸模式 ===
  const [immersive, setImmersive] = useState(false);
  const defaultAmbient: AmbientId = "silence";
  const [ambient, setAmbient] = useState<AmbientId>(defaultAmbient);
  const [ambientOn, setAmbientOn] = useState(false);
  const ambientRef = useRef<ReturnType<typeof createAmbient> | null>(null);

  useEffect(() => setHydrated(true), []);

  // body 滚动锁
  useEffect(() => {
    if (!immersive) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [immersive]);

  // Esc 退出
  useEffect(() => {
    if (!immersive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setImmersive(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [immersive]);

  // 环境音生命周期
  useEffect(() => {
    if (!ambientOn || ambient === "silence") {
      ambientRef.current?.stop();
      ambientRef.current = null;
      return;
    }
    const h = createAmbient(ambient);
    h.start();
    ambientRef.current = h;
    return () => h.stop();
  }, [ambient, ambientOn]);
  useEffect(() => {
    return () => {
      ambientRef.current?.stop();
      ambientRef.current = null;
    };
  }, []);

  if (hydrated && panel.length < 2) {
    if (typeof window !== "undefined") {
      window.location.replace("/council/");
    } else {
      notFound();
    }
  }

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [turns, streaming]);

  // 剧本开场:首次进入时插入一条 system 消息(只在 hydrated、没做过同台时显示)
  useEffect(() => {
    if (!hydrated) return;
    if (turns.length > 0) return;
    const key = `philosophy-cabin.council-scene.v1.${ids.join("_")}`;
    try {
      if (localStorage.getItem(key)) return;
    } catch {
      /* noop */
    }
    const sceneText = sceneFor(panel);
    if (!sceneText) return;
    setTurns([
      {
        role: "council",
        parts: panel.map((p) => ({ id: p.id })),
        activeId: null,
        // 用 text 字段当系统消息,渲染时识别
        text: `【场景】${sceneText}`,
      } as any,
    ]);
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* noop */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  // 是否在打字中
  const isTyping =
    streaming && turns.length > 0 && turns[turns.length - 1]?.role === "council";

  async function ask() {
    const text = prompt.trim();
    if (!text || streaming || panel.length < 2) return;
    setError(null);
    setPrompt("");
    setStreaming(true);

    setTurns((cur) => [...cur, { role: "user", text }]);
    setTurns((cur) => [
      ...cur,
      {
        role: "council",
        parts: panel.map((p) => ({ id: p.id })),
        activeId: panel[0]?.id ?? null,
        activePhase: "opening",
      },
    ]);

    await runCouncil(
      panel.map((p) => p.id),
      text,
      getPhilosopherById,
      {
        onSwitch: (p, _idx, phase) => {
          setTurns((cur) => {
            const copy = [...cur];
            const last = copy[copy.length - 1];
            if (last && last.role === "council") {
              copy[copy.length - 1] = {
                ...last,
                activeId: p.id,
                activePhase: phase,
              };
            }
            return copy;
          });
        },
        onChunk: (delta, p, _idx, phase) => {
          setTurns((cur) => {
            const copy = [...cur];
            const last = copy[copy.length - 1];
            if (last && last.role === "council" && last.parts) {
              const parts = last.parts.map((x) => {
                if (x.id !== p.id) return x;
                if (phase === "rebuttal") {
                  return { ...x, rebuttal: (x.rebuttal || "") + delta };
                }
                return { ...x, opening: (x.opening || "") + delta };
              });
              copy[copy.length - 1] = {
                ...last,
                parts,
                activeId: p.id,
                activePhase: phase,
              };
            }
            return copy;
          });
        },
        onComplete: () => {},
        onError: (msg) => setError(msg),
      }
    );
    setTurns((cur) => {
      const copy = [...cur];
      const last = copy[copy.length - 1];
      if (last && last.role === "council") {
        copy[copy.length - 1] = { ...last, activeId: null, activePhase: null };
      }
      return copy;
    });
    setStreaming(false);
  }

  // ============ 沉浸模式:整页替换 ============
  if (immersive) {
    return (
      <div className="immersive-chat chat-shell fixed inset-0 z-40 flex flex-col bg-[#13110F] text-[#EFE6D2]">
        {/* 顶部栏 */}
        <div className="flex items-center justify-between border-b border-[#5E5028]/30 px-6 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Users className="h-4 w-4 text-[#B8924B] shrink-0" />
            <div className="min-w-0">
              <div className="font-serif text-base text-[#EFE6D2] truncate">
                同台:{panel.map((p) => p.name).join(" · ")}
              </div>
              <div className="text-xs text-[#B5A98A] truncate">
                卷五 · 同台对话
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1 text-xs opacity-70">
              <Loader2 className="h-3.5 w-3.5" /> 流式
            </span>

            {/* 环境音 */}
            <div className="ambient-controls flex items-center gap-1 rounded-full border border-[#5E5028]/40 bg-black/30 px-2 py-1">
              {(
                [
                  { id: "music", icon: Coffee },
                  { id: "bgm", icon: Music2 },
                  { id: "rain", icon: CloudRain },
                  { id: "wind", icon: Wind },
                  { id: "incense", icon: AudioWaveform },
                  { id: "silence", icon: Moon },
                ] as { id: AmbientId; icon: any }[]
              ).map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setAmbient(id);
                    if (id !== "silence") setAmbientOn(true);
                    else setAmbientOn(false);
                  }}
                  aria-label={AMBIENT_LABEL[id]}
                  title={AMBIENT_LABEL[id]}
                  className={
                    "inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors " +
                    (ambient === id
                      ? "bg-[#B8924B] text-[#13110F]"
                      : "text-[#B5A98A] hover:bg-white/10")
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmbientOn((v) => !v)}
                className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#B5A98A] hover:bg-white/10"
                aria-label={ambientOn ? "静音" : "开启环境音"}
                title={ambientOn ? "静音" : "开启环境音"}
              >
                {ambientOn ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <button
              onClick={() => setImmersive(false)}
              aria-label="退出沉浸"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#B8924B]/60 bg-[#B8924B]/10 text-[#B8924B] hover:bg-[#B8924B]/20"
              title="退出沉浸"
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 同台席 · 头像横轴 */}
        <div className="border-b border-[#5E5028]/30 px-6 py-4">
          <ul
            className="grid gap-3"
            style={{
              gridTemplateColumns: `repeat(${panel.length}, minmax(0, 1fr))`,
            }}
          >
            {panel.map((p) => {
              const isActive =
                turns.length > 0 &&
                turns[turns.length - 1]?.role === "council" &&
                turns[turns.length - 1]?.activeId === p.id;
              return (
                <li
                  key={p.id}
                  className={
                    "flex flex-col items-center gap-2 rounded-lg border p-3 transition-all " +
                    (isActive
                      ? "border-[#B8924B]/60 bg-black/30 shadow-[0_0_0_3px_rgba(184,146,75,0.10)]"
                      : "border-[#5E5028]/30 bg-black/20")
                  }
                >
                  <div className="relative">
                    {isActive && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute -inset-1 rounded-full bg-[#B8924B]/25 animate-ping"
                      />
                    )}
                    <div className={"relative " + (isActive ? "talking-council" : "")}>
                      <PhilosopherAvatar
                        p={p}
                        size="md"
                        className={isActive ? "scale-110" : ""}
                      />
                    </div>
                  </div>
                  <div className="text-brush text-sm text-[#EFE6D2] text-center">
                    {p.name}
                  </div>
                  <div className="text-[10px] tracking-[0.3em] text-[#B5A98A] text-center truncate w-full">
                    {p.era}
                  </div>
                  {isActive && (
                    <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[#B8924B]/15 px-2 py-0.5 text-[10px] tracking-[0.3em] text-[#B8924B]">
                      <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[#B8924B]" />
                      发言中
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* 主卷 */}
        <div className="chat-messages flex-1 overflow-y-auto px-6 sm:px-12 py-6 space-y-4 scroll-thin">
          {turns.length === 0 && (
            <p className="text-sm text-[#B5A98A]">
              在下方写下第一个问题,让同台的 {panel.length} 位哲人作答。
            </p>
          )}
          {turns.map((t, i) => {
            // 场景系统消息(剧本开场)
            if (
              t.role === "council" &&
              !t.parts?.some(
                (p) => p.opening !== undefined || p.rebuttal !== undefined
              ) &&
              typeof t.text === "string" &&
              t.text.startsWith("【场景】")
            ) {
              return (
                <div
                  key={i}
                  className="mx-auto my-2 max-w-md rounded-md border border-[#B8924B]/40 bg-black/30 px-5 py-4 text-center text-sm italic leading-relaxed text-[#B5A98A]"
                >
                  <p className="mb-2 text-[10px] tracking-[0.5em] text-[#B8924B]">
                    场 · 景
                  </p>
                  {renderWithEmphasis(
                    (t.text || "").replace(/^【场景】/, ""),
                    "bg-[#B8924B]/20 text-[#EFE6D2] ring-[#B8924B]/40"
                  )}
                </div>
              );
            }

            if (t.role === "user") {
              return (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-[#5E5028]/80 px-4 py-2.5 text-sm leading-relaxed text-[#EFE6D2]">
                    {renderWithEmphasis(t.text || "", EMPHASIS_IMMERSIVE)}
                  </div>
                </div>
              );
            }

            return (
              <div key={i} className="space-y-3">
                {t.parts?.map((p) => {
                  const pp = getPhilosopherById(p.id);
                  if (!pp) return null;
                  return (
                    <div key={p.id} className="space-y-3">
                      {/* 第一段:立论 */}
                      {(p.opening !== undefined) &&
                        renderSpeakerBlock(
                          pp,
                          p.opening || "",
                          t.activeId === p.id &&
                            t.activePhase === "opening",
                          "opening",
                          immersive
                        )}

                      {/* 质询分隔头:本哲人已立论,第二轮质询出现后,中间加分隔 */}
                      {p.opening !== undefined && p.rebuttal !== undefined && (
                        <div className="flex items-center gap-3 px-12 py-1">
                          <span
                            className={
                              "h-px flex-1 " +
                              (immersive
                                ? "bg-[#5E5028]/50"
                                : "border-ink/15")
                            }
                          />
                          <span
                            className={
                              "text-[10px] tracking-[0.3em] " +
                              (immersive
                                ? "text-[#B8924B]/70"
                                : "text-vermilion/70")
                            }
                          >
                            质 询
                          </span>
                          <span
                            className={
                              "h-px flex-1 " +
                              (immersive
                                ? "bg-[#5E5028]/50"
                                : "border-ink/15")
                            }
                          />
                        </div>
                      )}

                      {/* 第二段:质询回应 */}
                      {p.rebuttal !== undefined &&
                        renderSpeakerBlock(
                          pp,
                          p.rebuttal || "",
                          t.activeId === p.id &&
                            t.activePhase === "rebuttal",
                          "rebuttal",
                          immersive
                        )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          {error && (
            <div className="rounded-md border border-[#B8924B]/40 bg-[#B8924B]/10 px-3 py-2 text-xs text-[#B8924B]">
              <div className="font-serif">同台遇到了岔路。</div>
              <div className="mt-1 whitespace-pre-wrap text-[#B5A98A]">{error}</div>
            </div>
          )}
        </div>

        {/* 输入区 */}
        <div className="border-t border-[#5E5028]/30 px-6 sm:px-12 py-4 bg-black/40">
          <div className="flex items-end gap-2">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={2}
              placeholder="向同台席问一句……"
              className="min-w-0 flex-1 resize-none rounded-lg border border-[#5E5028]/40 bg-black/40 px-3 py-2 text-sm leading-relaxed text-[#EFE6D2] placeholder:text-[#7A6E55] focus:border-[#B8924B] focus:outline-none"
              style={{ caretColor: "#B8924B" }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask();
                }
              }}
            />
            <button
              onClick={ask}
              disabled={streaming || !prompt.trim()}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#B8924B] text-[#13110F] disabled:opacity-40 hover:bg-[#B8924B]/90"
              aria-label="发送"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] tracking-[0.3em] text-[#7A6E55]">
            按 Esc 或右上 ⤢ 退出沉浸
          </p>
        </div>

        {/* 内联样式:头像呼吸 + 三点跳动 */}
        <style jsx>{`
          .talking-council {
            animation: councilTalk 1.2s ease-in-out infinite;
            transform-origin: center;
          }
          @keyframes councilTalk {
            0%,
            100% {
              transform: scale(1);
            }
            50% {
              transform: scale(1.12);
            }
          }
          .dot {
            display: inline-block;
            width: 4px;
            height: 4px;
            border-radius: 50%;
            background: currentColor;
            animation: dotBounce 1.2s ease-in-out infinite;
          }
          .dot:nth-child(2) {
            animation-delay: 0.15s;
          }
          .dot:nth-child(3) {
            animation-delay: 0.3s;
          }
          @keyframes dotBounce {
            0%,
            60%,
            100% {
              transform: translateY(0);
              opacity: 0.4;
            }
            30% {
              transform: translateY(-3px);
              opacity: 1;
            }
          }
        `}</style>
      </div>
    );
  }

  // ============ 普通模式(原有 UI) ============
  return (
    <section className="council-chat-page">
      <header className="council-chat-heading">
        <div className="text-[10px] tracking-[0.5em] text-ink-mute">
          同台 · 五室
        </div>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-brush text-xl sm:text-3xl text-ink">
            <Users className="inline h-7 w-7 -translate-y-0.5 text-vermilion" />
            <span className="ml-2">同台: {panel.map((p) => p.name).join(" · ")}</span>
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setImmersive(true)}
              aria-label="沉浸对话"
              title="沉浸对话"
              className="inline-flex items-center gap-1 rounded-sm border border-ink/15 bg-paper px-3 py-2 text-xs text-ink-soft hover:bg-paper-warm"
            >
              <Maximize2 className="h-3.5 w-3.5" /> 沉浸
            </button>
            <Link
              href="/council"
              className="inline-flex items-center gap-1 text-xs text-vermilion hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> 换人
            </Link>
          </div>
        </div>
        <p className="mt-2 max-w-prose text-sm text-ink-soft">
          你问一句,他们依次作答。每位守自己的立场与口吻,不强求共识。
        </p>
      </header>

      {/* === 同台席 · 头像横轴(主视觉) === */}
      <div className="council-participants rounded-md border border-ink/15 bg-paper-2/80 p-3">
        <div className="mb-3 flex items-baseline justify-between">
          <div className="text-[10px] tracking-[0.4em] text-ink-mute">同台席</div>
          <div className="text-[10px] tracking-[0.3em] text-ink-mute">
            {streaming ? (
              <span className="inline-flex items-center gap-1 text-vermilion">
                <Loader2 className="h-3 w-3 animate-spin" />
                正在依次作答
              </span>
            ) : (
              <span>{panel.length} 位 · 守各自的立场</span>
            )}
          </div>
        </div>
        <ul
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${panel.length}, minmax(0, 1fr))` }}
        >
          {panel.map((p) => {
            const isActive =
              turns.length > 0 &&
              turns[turns.length - 1]?.role === "council" &&
              turns[turns.length - 1]?.activeId === p.id;
            return (
              <li
                key={p.id}
                className={
                  "flex flex-col items-center gap-2 rounded-lg border p-3 transition-all " +
                  (isActive
                    ? "border-vermilion/50 bg-paper shadow-vintage"
                    : "border-ink/10 bg-paper/60")
                }
              >
                <PhilosopherAvatar
                  p={p}
                  size={isActive ? "lg" : "md"}
                  className={isActive ? "scale-105" : ""}
                />
                <div className="text-brush text-sm text-ink text-center">
                  {p.name}
                </div>
                <div className="text-[10px] tracking-[0.3em] text-ink-mute text-center truncate w-full">
                  {p.era}
                </div>
                {isActive && (
                  <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-vermilion/10 px-2 py-0.5 text-[10px] tracking-[0.3em] text-vermilion">
                    <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-vermilion" />
                    发言中
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* === 主卷 === */}
      <div className="council-chat-frame chat-shell flex flex-col border border-ink/15 bg-paper-2/80">
        <div className="flex items-center justify-between border-b border-ink/15 bg-paper px-5 py-3">
          <div className="text-brush text-base text-ink">同台对话</div>
          <span className="text-[10px] tracking-[0.3em] text-ink-mute">
            流 · 多人依次
          </span>
        </div>

        <div
          ref={scrollRef}
          className="chat-messages flex-1 overflow-y-auto px-5 py-5 space-y-4 scroll-thin"
        >
          {turns.length === 0 && (
            <p className="text-sm text-ink-mute">
              在下方写下第一个问题,让同台的{panel.length}位哲人作答。
            </p>
          )}
          {turns.map((t, i) => {
            // 场景系统消息(剧本开场)
            if (
              t.role === "council" &&
              !t.parts?.some(
                (p) => p.opening !== undefined || p.rebuttal !== undefined
              ) &&
              typeof t.text === "string" &&
              t.text.startsWith("【场景】")
            ) {
              return (
                <div
                  key={i}
                  className="mx-auto my-2 max-w-md rounded-md border border-vermilion/30 bg-paper-2 px-5 py-4 text-center text-sm italic leading-relaxed text-ink-soft"
                >
                  <p className="mb-2 text-[10px] tracking-[0.5em] text-vermilion/70">
                    场 · 景
                  </p>
                  {renderWithEmphasis(
                    (t.text || "").replace(/^【场景】/, ""),
                    EMPHASIS_DEFAULT
                  )}
                </div>
              );
            }

            if (t.role === "user") {
              return (
                <div key={i} className="flex justify-end">
                  <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-ink px-4 py-2.5 text-sm leading-relaxed text-paper">
                    {renderWithEmphasis(t.text || "", EMPHASIS_DEFAULT)}
                  </div>
                </div>
              );
            }
            return (
              <div key={i} className="space-y-3">
                {t.parts?.map((p) => {
                  const pp = getPhilosopherById(p.id);
                  if (!pp) return null;
                  return (
                    <div key={p.id} className="space-y-3">
                      {(p.opening !== undefined) &&
                        renderSpeakerBlock(
                          pp,
                          p.opening || "",
                          t.activeId === p.id &&
                            t.activePhase === "opening",
                          "opening",
                          immersive
                        )}
                      {p.opening !== undefined && p.rebuttal !== undefined && (
                        <div className="flex items-center gap-3 py-1">
                          <span className="h-px flex-1 bg-ink/15" />
                          <span className="text-[10px] tracking-[0.3em] text-vermilion/70">
                            质 询
                          </span>
                          <span className="h-px flex-1 bg-ink/15" />
                        </div>
                      )}
                      {p.rebuttal !== undefined &&
                        renderSpeakerBlock(
                          pp,
                          p.rebuttal || "",
                          t.activeId === p.id &&
                            t.activePhase === "rebuttal",
                          "rebuttal",
                          immersive
                        )}
                    </div>
                  );
                })}
              </div>
            );
          })}

          {error && (
            <div className="rounded-md border border-vermilion/40 bg-vermilion/5 px-3 py-2 text-xs text-vermilion">
              <div className="font-serif">同台遇到了岔路。</div>
              <div className="mt-1 whitespace-pre-wrap text-ink-soft">{error}</div>
            </div>
          )}
        </div>

        <div className="chat-composer border-t border-ink/15 bg-paper px-4 py-3">
          <div className="flex items-end gap-2">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={2}
              placeholder="向同台席问一句……"
              className="min-w-0 flex-1 resize-none rounded-sm border-2 border-ink/25 bg-paper-warm px-3 py-2 text-sm leading-relaxed focus:border-vermilion focus:outline-none placeholder:text-ink-mute"
              style={{ color: "#0E0B07", caretColor: "#B14A3B" }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  ask();
                }
              }}
            />
            <button
              onClick={ask}
              disabled={streaming || !prompt.trim()}
              className="inline-flex h-10 w-10 items-center justify-center bg-vermilion disabled:opacity-40 hover:bg-vermilion/90 rounded-sm"
              style={{ color: "#F8F4EA" }}
              aria-label="发送"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* === 单人入口 === */}
      <div className="council-individual mt-6 rounded-md border border-ink/10 bg-paper-2/60 p-3">
        <div className="mb-2 text-[10px] tracking-[0.4em] text-ink-mute">
          单独拜访
        </div>
        <ul className="flex flex-wrap gap-2">
          {panel.map((p) => (
            <li key={p.id}>
              <Link
                href={`/chat/${p.id}`}
                className="inline-flex items-center gap-2 rounded-sm border border-ink/15 bg-paper px-3 py-1.5 text-xs text-ink-soft hover:bg-paper-warm hover:text-ink transition-colors"
              >
                <PhilosopherAvatar p={p} size="xs" />
                与{p.name}单独对谈 →
              </Link>
            </li>
          ))}
        </ul>
      </div>

      {/* 普通模式的样式 */}
      <style jsx>{`
        .talking-council {
          animation: councilTalk 1.2s ease-in-out infinite;
          transform-origin: center;
        }
        @keyframes councilTalk {
          0%,
          100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.12);
          }
        }
        .dot-council {
          display: inline-block;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: currentColor;
          animation: dotBounceC 1.2s ease-in-out infinite;
        }
        .dot-council:nth-child(2) {
          animation-delay: 0.15s;
        }
        .dot-council:nth-child(3) {
          animation-delay: 0.3s;
        }
        @keyframes dotBounceC {
          0%,
          60%,
          100% {
            transform: translateY(0);
            opacity: 0.4;
          }
          30% {
            transform: translateY(-3px);
            opacity: 1;
          }
        }
      `}</style>
    </section>
  );
}
export default function CouncilSession(){const [ids,setIds]=useState<string|null>(null);useEffect(()=>{const s=new URLSearchParams(window.location.search).get("ids");setIds(s||"socrates,zhuangzi")},[]);if(ids===null)return <section className="pt-10">正在准备同台…</section>;return <CouncilChat params={{ids}}/>;}