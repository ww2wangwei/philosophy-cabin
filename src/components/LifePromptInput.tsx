"use client";
import { lifeProblems } from "@/data/lifeProblems";
import { Loader2, Send } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { apiFetch } from "@/lib/api-client";

export type LifePromptInputHandle = {
  /** 把文本填入输入框,并聚焦光标 */
  prefill: (text: string) => void;
  /** 当前正在展示「已填入」反馈(短暂的朱砂高亮) */
  justFilled: boolean;
};

type Props = {
  onResult: (text: string) => void;
  onStreamingChange: (b: boolean) => void;
  onError?: (msg: string | null) => void;
  streamingText: string;
  isStreaming: boolean;
};

const LifePromptInput = forwardRef<LifePromptInputHandle, Props>(function LifePromptInput(
  {
    onResult,
    onStreamingChange,
    onError,
    streamingText,
    isStreaming,
  },
  ref
) {
  const [problem, setProblem] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [justFilled, setJustFilled] = useState(false);
  const justFilledTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useImperativeHandle(ref, () => ({
    prefill(text: string) {
      setProblem(text);
      // 触发「已填入」反馈
      setJustFilled(true);
      if (justFilledTimer.current) clearTimeout(justFilledTimer.current);
      justFilledTimer.current = setTimeout(() => setJustFilled(false), 900);
      // 等 React 把新值 commit 进 DOM 后再聚焦
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (el) {
          el.focus();
          // 把光标放到末尾
          el.selectionStart = el.selectionEnd = text.length;
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    },
    get justFilled() {
      return justFilled;
    },
  }));

  function setErrorProxy(v: string | null) {
    setError(v);
    onError?.(v);
  }

  // 卸载时清掉定时器,避免 setState on unmounted
  useEffect(() => {
    return () => {
      if (justFilledTimer.current) clearTimeout(justFilledTimer.current);
    };
  }, []);

  async function run() {
    const text = problem.trim();
    if (!text || isStreaming) return;
    setErrorProxy(null);
    onResult("");
    onStreamingChange(true);
    try {
      const res = await apiFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "life",
          userProblem: text,
          messages: [{ role: "user", content: text }],
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `请求失败 (${res.status})`);
      }
      if (!res.body) throw new Error("没有可读取的响应流");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        onResult(acc);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "未知错误";
      setErrorProxy(msg);
    } finally {
      onStreamingChange(false);
    }
  }

  function pickExample(t: string) {
    setProblem(t);
  }

  return (
    <div
      className={
        "relative rounded-2xl border bg-paper-2/60 p-6 shadow-vintage transition-all duration-300 " +
        (justFilled
          ? "border-vermilion bg-vermilion/5 shadow-[0_0_0_3px_rgba(177,74,59,0.18)]"
          : "border-ink/10")
      }
    >
      {/* 「已填入」反馈徽章(短暂显示) */}
      {justFilled && (
        <div
          aria-hidden
          className="absolute -top-3 right-4 inline-flex items-center gap-1.5 rounded-full bg-vermilion px-3 py-1 text-xs text-paper shadow-vintage"
        >
          <Loader2 className="h-3 w-3 animate-spin" />
          <span>已填入 ✓</span>
        </div>
      )}
      <label
        htmlFor="problem"
        className="font-serif text-lg text-ink"
      >
        描述你眼前的难题
      </label>
      <p className="mt-1 text-sm text-ink-soft">
        越具体越好。AI 会综合 2–3 位哲学家的视角,为你梳理背景、各家回响与可执行的行动。
      </p>

      <textarea
        id="problem"
        ref={textareaRef}
        value={problem}
        onChange={(e) => setProblem(e.target.value)}
        rows={4}
        placeholder="例如:我已经内卷到失眠,但停下来又焦虑被抛下。如何是好?"
        className="mt-4 w-full resize-none rounded-lg border-2 border-ink/25 bg-paper px-4 py-3 text-base leading-relaxed focus:border-vermilion focus:outline-none placeholder:text-ink-mute"
        style={{ color: "#0E0B07", caretColor: "#B14A3B" }}
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="self-center text-xs text-ink-mute">示例</span>
        {lifeProblems.slice(0, 6).map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => pickExample(p.description)}
            className="rounded-full border border-ink/15 bg-paper px-3 py-1 text-xs hover:bg-paper-2"
            style={{ color: "#3B2E22" }}
          >
            <span className="mr-1 text-vermilion" aria-hidden>
              {p.emoji}
            </span>
            {p.title}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-ink-mute">
          {problem.length}/600
        </p>
        <button
          onClick={run}
          disabled={isStreaming || !problem.trim()}
          className="inline-flex items-center gap-2 rounded-full bg-vermilion px-5 py-2 font-medium shadow-vintage hover:bg-vermilion/90 disabled:opacity-40 transition-colors"
          style={{ color: "#F8F4EA" }}
        >
          {isStreaming ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>求解中…</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>求解</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mt-4 rounded-md bg-vermilion/10 px-3 py-2 text-xs text-vermilion">
          {error}
        </div>
      )}

      {isStreaming && !streamingText && (
        <p className="mt-4 text-xs text-ink-mute">
          等待几位哲学家入席……
        </p>
      )}
    </div>
  );
});

export default LifePromptInput;
