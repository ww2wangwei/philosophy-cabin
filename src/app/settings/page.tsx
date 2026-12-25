"use client";
import { useEffect, useState } from "react";
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  clearSettings,
  type ModelSettings,
} from "@/lib/settings";
import { apiFetch } from "@/lib/api-client";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Save,
  Settings as SettingsIcon,
  Zap,
} from "lucide-react";

type TestState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; model: string; latencyMs: number }
  | { kind: "fail"; message: string };

export default function SettingsPage() {
  const [draft, setDraft] = useState<ModelSettings>(DEFAULT_SETTINGS);
  const [showKey, setShowKey] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [test, setTest] = useState<TestState>({ kind: "idle" });

  useEffect(() => {
    void loadSettings().then((s)=>{setDraft(s);if(s.apiKey)setSavedAt(Date.now());}).catch(()=>setTest({kind:"fail",message:"无法读取安全配置，请重新填写。"}));
  }, []);

  function set<K extends keyof ModelSettings>(k: K, v: ModelSettings[K]) {
    setSavedAt(null);
    setDraft((d) => ({ ...d, [k]: v, ...(k==="baseURL"&&d.baseURL!==v?{apiKey:""}:{}) }));
  }

  async function onSave() {
    try { await saveSettings(draft); setSavedAt(Date.now()); setTest({kind:"idle"}); }
    catch(e){setTest({kind:"fail",message:e instanceof Error?e.message:"保存失败"});}
  }

  async function onReset() {
    if (!confirm("清空手机内保存的 API Key 与配置？历史资料与收藏不会删除。")) return;
    try{await clearSettings();setDraft(DEFAULT_SETTINGS);setSavedAt(null);setTest({kind:"idle"});}catch(e){setTest({kind:"fail",message:"清除失败"});}
  }

  async function onTest() {
    setTest({ kind: "loading" });
    try {
      const start = Date.now();
      const res = await apiFetch("/api/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const latency = Date.now() - start;
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTest({
          kind: "fail",
          message: data.error || `HTTP ${res.status}`,
        });
        return;
      }
      setTest({
        kind: "ok",
        model: data.model || draft.model,
        latencyMs: latency,
      });
    } catch (e) {
      const m = e instanceof Error ? e.message : "未知错误";
      setTest({ kind: "fail", message: m });
    }
  }

  return (
    <section className="settings-page">
      <header className="mb-8 max-w-2xl">
        <div className="text-[10px] tracking-[0.5em] text-ink-mute">
          卷四 · 设
        </div>
        <h1 className="mt-2 text-brush text-3xl sm:text-5xl text-ink">
          模型<span className="text-vermilion">设置</span>
        </h1>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink-soft">
          手机端配置 API Key、HTTPS 接入端点和模型名。密钥由 Android Keystore 加密保存；对话按需直接发送至你选择的服务，不经电脑。
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        {/* 左:表单 */}
        <div className="scroll-edge rounded-md border-2 border-ink/15 bg-paper-2/80 p-6 shadow-vintage">
          <div className="flex items-center gap-3">
            <span className="seal h-9 w-9 text-sm" aria-hidden>
              <SettingsIcon className="h-4 w-4" />
            </span>
            <h2 className="text-brush text-xl text-ink">接入设置</h2>
          </div>

          <div className="mt-6 space-y-5">
            <Field
              label="API Key"
              hint="形如 sk-...,sk-ant-... 或您所用网关的对应 token"
            >
              <div className="relative">
                <input
                  type={showKey ? "text" : "password"}
                  value={draft.apiKey}
                  onChange={(e) => set("apiKey", e.target.value)}
                  placeholder="sk-..."
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-sm border border-ink/20 bg-paper px-3 py-2 pr-10 font-mono text-sm text-ink placeholder:text-ink-mute focus:border-vermilion focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((s) => !s)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-mute hover:text-ink"
                  aria-label={showKey ? "隐藏 key" : "显示 key"}
                >
                  {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>

            <Field
              label="Base URL"
              hint="OpenAI 兼容网关端点,带 /v1 结尾"
            >
              <input
                type="text"
                value={draft.baseURL}
                onChange={(e) => set("baseURL", e.target.value)}
                placeholder="https://api.deepseek.com/v1"
                spellCheck={false}
                className="w-full rounded-sm border border-ink/20 bg-paper px-3 py-2 font-mono text-sm text-ink placeholder:text-ink-mute focus:border-vermilion focus:outline-none"
              />
            </Field>

            <Field
              label="模型"
              hint="对应服务支持的具体模型名(例:deepseek-chat、gpt-4o-mini)"
            >
              <input
                type="text"
                value={draft.model}
                onChange={(e) => set("model", e.target.value)}
                placeholder="deepseek-chat"
                spellCheck={false}
                className="w-full rounded-sm border border-ink/20 bg-paper px-3 py-2 font-mono text-sm text-ink placeholder:text-ink-mute focus:border-vermilion focus:outline-none"
              />
            </Field>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-ink-mute">
              {savedAt
                ? `已保存于 ${new Date(savedAt).toLocaleTimeString()}`
                : "未保存 — 修改后请点保存"}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={onReset}
                className="inline-flex items-center gap-1 rounded-sm border border-ink/15 bg-paper px-4 py-2 text-sm text-ink-soft hover:bg-paper-2"
              >
                <RotateCcw className="h-4 w-4" />
                清空
              </button>
              <button
                onClick={onSave}
                className="inline-flex items-center gap-2 rounded-sm bg-ink px-4 py-2 text-sm text-paper hover:bg-ink-soft"
              >
                <Save className="h-4 w-4" />
                保存
              </button>
            </div>
          </div>
        </div>

        {/* 右:测试 + 预设 */}
        <aside className="space-y-5">
          <div className="scroll-edge rounded-md border-2 border-ink/15 bg-paper-2/80 p-5 shadow-ink-soft">
            <div className="flex items-center gap-3">
              <span className="seal h-9 w-9 text-sm" aria-hidden>
                <Zap className="h-4 w-4" />
              </span>
              <h2 className="text-brush text-lg text-ink">测试连接</h2>
            </div>
            <p className="mt-2 text-[11px] text-ink-mute">
              会以表单当前值发起一个轻量请求,确认 key、baseURL、模型都通。
              测试可能消耗少量模型额度。
            </p>
            <button
              onClick={onTest}
              disabled={test.kind === "loading"}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-vermilion px-4 py-2 text-sm text-paper hover:bg-vermilion/90 disabled:opacity-50"
            >
              {test.kind === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  正在测试…
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  发起测试请求
                </>
              )}
            </button>

            <TestResult test={test} />
          </div>

          <div className="scroll-edge rounded-md border-2 border-ink/15 bg-paper-2/80 p-5 shadow-ink-soft">
            <div className="text-[10px] tracking-[0.4em] text-ink-mute">
              快速选择模型服务
            </div>
            <ul className="mt-3 space-y-2">
              {[
                { name: "DeepSeek", baseURL: "https://api.deepseek.com/v1", model: "deepseek-chat" },
                { name: "Moonshot (Kimi)", baseURL: "https://api.moonshot.cn/v1", model: "moonshot-v1-8k" },
                { name: "SiliconFlow", baseURL: "https://api.siliconflow.cn/v1", model: "Qwen/Qwen2.5-7B-Instruct" },
                { name: "OpenAI", baseURL: "https://api.openai.com/v1", model: "gpt-4o-mini" },
                { name: "MiniMax", baseURL: "https://api.minimaxi.com/v1", model: "MiniMax-M3.1-Flash" },
              ].map((p) => (
                <li key={p.name}>
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((d) => ({
                        ...d,
                        baseURL: p.baseURL,
                        model: p.model,
                        apiKey: d.baseURL===p.baseURL?d.apiKey:"",
                      }))
                    }
                    className="group flex w-full items-center justify-between rounded-sm border border-ink/10 bg-paper px-3 py-2 text-left text-sm hover:bg-paper-2"
                  >
                    <span className="text-ink">{p.name}</span>
                    <span className="font-mono text-[10px] text-ink-mute group-hover:text-vermilion">
                      {p.model}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[10px] text-ink-mute">
              切换服务时会清空原 Key，避免误发给不同服务商。
            </p>
          </div>

          <div className="scroll-edge rounded-md border-2 border-ink/15 bg-paper-2/80 p-5 text-xs text-ink-soft shadow-ink-soft">
            <div className="text-[10px] tracking-[0.4em] text-ink-mute">
              备注
            </div>
            <p className="mt-2 leading-relaxed">
              Key 不在 APK 或源码内，修改地址后需重新填写。仅在你发起对话或测试模型时使用；可能消耗 API 额度。
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-brush text-sm text-ink">{label}</span>
      {hint && <span className="ml-2 text-[11px] text-ink-mute">· {hint}</span>}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function TestResult({ test }: { test: TestState }) {
  if (test.kind === "idle") return null;
  if (test.kind === "loading") return null;
  if (test.kind === "ok") {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-sm border border-jade/30 bg-jade/5 px-3 py-2 text-xs text-jade">
        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <div>
          <div className="font-medium">连接成功</div>
          <div className="mt-0.5 text-[11px] text-ink-mute">
            模型 <code className="font-mono">{test.model}</code>,
            往返约 {test.latencyMs} ms
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-3 rounded-sm border border-vermilion/30 bg-vermilion/5 px-3 py-2 text-xs text-vermilion">
      <div className="font-medium">连接失败</div>
      <div className="mt-0.5 whitespace-pre-wrap text-[11px]">{test.message}</div>
    </div>
  );
}