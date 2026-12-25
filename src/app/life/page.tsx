"use client";
import { lifeProblems } from "@/data/lifeProblems";
import { getPhilosopherById } from "@/lib/philosophy";
import LifePromptInput, {
  type LifePromptInputHandle,
} from "@/components/LifePromptInput";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import { useRef, useState } from "react";
import { Loader2 } from "lucide-react";

export default function LifePage() {
  const [result, setResult] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<LifePromptInputHandle | null>(null);
  const [filling, setFilling] = useState<string | null>(null);

  function pickProblem(id: string, text: string) {
    setFilling(id);
    inputRef.current?.prefill(text);
    setTimeout(() => setFilling((cur) => (cur === id ? null : cur)), 900);
  }

  return (
    <section className="life-page">
      <header className="mb-8 max-w-2xl">
        <div className="text-[10px] tracking-[0.5em] text-ink-mute">
          卷三 · 庭辩
        </div>
        <h1 className="mt-2 text-brush text-3xl sm:text-5xl text-ink">
          把<span className="text-vermilion">难题</span>,
          <br className="sm:hidden" />
          交由这几<span className="text-aegean">位</span>。
        </h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink-soft">
          描述你眼前的难题。AI 将综合 2–3 位最相关的哲学家,
          先解读背景,再各家回响,给出一条综合启示,
          以及几条今天就能迈出的小步。
        </p>
      </header>

      <div className="life-layout grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <LifePromptInput
            ref={inputRef}
            onResult={setResult}
            onStreamingChange={setStreaming}
            onError={setError}
            streamingText={result}
            isStreaming={streaming}
          />

          <div className="life-examples mt-10">
            <h3 className="text-brush text-lg text-ink">现成的题,点击填入</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {lifeProblems.map((p) => {
                const picks = p.picks
                  .map((id) => getPhilosopherById(id))
                  .filter(Boolean) as NonNullable<
                    ReturnType<typeof getPhilosopherById>
                  >[];
                return (
                  <li key={p.id}>
                     <button
                       type="button"
                       onClick={() => pickProblem(p.id, p.description)}
                       aria-label={`把「${p.title}」填入输入框`}
                       className={
                         "group block w-full rounded-md border bg-paper-2/60 p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion/40 " +
                         (filling === p.id
                           ? "border-vermilion bg-vermilion/5 shadow-vintage"
                           : "border-ink/15 hover:border-vermilion/40 hover:bg-paper-warm hover:shadow-vintage")
                       }
                     >
                      <div className="flex items-center gap-2">
                        <span className="seal h-7 w-7 text-sm" aria-hidden>
                          {p.emoji}
                        </span>
                        <span className="text-brush text-base text-ink group-hover:text-vermilion transition-colors">
                          {p.title}
                        </span>
                        {/* 「正在填入」的瞬间反馈 */}
                        <span
                          aria-hidden
                          className={
                            "ml-auto inline-flex items-center gap-1 rounded-full bg-vermilion px-2 py-0.5 text-[10px] text-paper shadow-vintage transition-all duration-200 " +
                            (filling === p.id
                              ? "opacity-100 scale-100"
                              : "opacity-0 scale-90 pointer-events-none")
                          }
                        >
                          <Loader2 className="h-3 w-3 animate-spin" />
                          已填入
                        </span>
                      </div>
                      <p className="mt-2 font-serif text-sm leading-relaxed text-ink-soft line-clamp-3">
                        {p.description}
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <span className="text-[10px] tracking-[0.3em] text-vermilion">
                          拟邀
                        </span>
                        <ul className="flex items-center -space-x-2">
                          {picks.map((q) => (
                            <li
                              key={q.id}
                              className="ring-2 ring-paper rounded-full"
                              title={q.name}
                            >
                              <PhilosopherAvatar p={q} size="xs" />
                            </li>
                          ))}
                        </ul>
                        <div className="flex flex-col leading-tight">
                          <span className="text-[11px] text-ink">
                            {picks.map((q) => q.name).join("、")}
                          </span>
                        </div>
                      </div>
                      {/* 悬停时右下角的小提示 */}
                      <div className="mt-2 text-right text-[10px] tracking-[0.3em] text-ink-mute opacity-0 transition-opacity group-hover:opacity-100">
                        点击填入 →
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <aside className="life-result lg:sticky lg:top-24 h-fit">
          <div className="scroll-edge relative rounded-md border-2 border-ink/20 bg-paper-2/80 p-6 shadow-vintage">
            <div className="absolute -top-3 left-6 inline-flex items-center gap-2 rounded-sm bg-paper px-3 py-1 text-xs text-ink-soft shadow">
              <span aria-hidden>📜</span>
              <span className="text-brush">合卷答案</span>
            </div>

            <h2 className="mt-1 text-brush text-xl text-ink">求解结果</h2>
            {error && !streaming && (
              <div className="mt-3 rounded-md border border-vermilion/40 bg-vermilion/5 px-3 py-2 text-xs text-vermilion">
                <div className="font-serif">几位哲人遇到了岔路。</div>
                <div className="mt-1 whitespace-pre-wrap text-ink-soft">
                  {error}
                </div>
              </div>
            )}
            {!result && !streaming && !error && (
              <p className="mt-3 text-sm text-ink-mute">
                这里会显示哲学家们的解答。先在上方写下你的难题。
              </p>
            )}
            {streaming && !result && (
              <div className="mt-4 flex items-center gap-2 text-sm text-ink-mute">
                <Loader2 className="h-4 w-4 animate-spin" /> 几位哲人正入席……
              </div>
            )}
            <div className="mt-3 whitespace-pre-wrap font-serif text-base leading-loose text-ink">
              {result}
              {streaming && result && (
                <span className="ml-1 inline-block h-4 w-1.5 bg-vermilion animate-ink-flicker align-middle" />
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
