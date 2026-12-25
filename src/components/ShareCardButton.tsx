"use client";
import { apiFetch } from "@/lib/api-client";
import { cabin,isNative } from "@/lib/native-bridge";
import { useEffect, useState } from "react";
import {
  Download,
  Image as ImageIcon,
  Loader2,
  Palette,
  Share2,
  X,
} from "lucide-react";
import {
  useAsked,
  useBookmarks,
  useBookmarkedQuotes,
  useRecentConversations,
  useSelfBio,
} from "@/lib/user-store";
import {
  type ShareCardInput,
  type ThemeId,
  THEME_LIST,
} from "@/lib/share-card";

const THEME_KEY = "philosophy-cabin.share-card-theme.v1";

/**
 * 「生成分享卡」按钮 + 预览弹窗
 * 收集本地数据 → POST /api/share-card → 弹窗显示 PNG → 下载 / 复制
 */
export default function ShareCardButton() {
  const [bio] = useSelfBio();
  const [bookmarks] = useBookmarks();
  const [asked] = useAsked();
  const [quotes] = useBookmarkedQuotes();
  const { data: recent } = useRecentConversations();

  const [theme, setTheme] = useState<ThemeId>("rice");
  const [hydrated, setHydrated] = useState(false);
  const [open, setOpen] = useState(false);
  const [pngUrl, setPngUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [phase, setPhase] = useState<"summarize" | "render">("render");
  const [error, setError] = useState<string | null>(null);

  // 读取 + 记忆色板
  useEffect(() => {
    setHydrated(true);
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved && ["rice", "jade", "twilight", "noir"].includes(saved)) {
        setTheme(saved as ThemeId);
      }
    } catch {
      /* noop */
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* noop */
    }
  }, [theme, hydrated]);

  async function generate() {
    setLoading(true);
    setPhase("summarize");
    setError(null);
    try {
      const notes: { philosopherId: string; note: string }[] = [];
      if (typeof window !== "undefined") {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (!k || !k.startsWith("philosophy-cabin.note.v1.")) continue;
          const id = k.slice("philosophy-cabin.note.v1.".length);
          const v = window.localStorage.getItem(k) || "";
          if (v.trim()) notes.push({ philosopherId: id, note: v });
        }
      }

      const lastConv = recent[0];
      const recentAssistant = lastConv
        ? {
            philosopherId: lastConv.philosopherId,
            text: lastConv.lastAssistantMsg,
          }
        : null;
      const recentUser = lastConv?.lastUserMsg ?? "";

      const input: ShareCardInput = {
        bio,
        asked,
        bookmarks,
        quotes,
        notes,
        recentAssistant,
        recentUser,
        theme,
      };

      setPhase("render");
      const res = await apiFetch("/api/share-card", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "image/png",
        },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `请求失败 (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      setPngUrl(url);
      setOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setLoading(false);
    }
  }

  // 关闭弹窗时释放 blob URL
  useEffect(() => {
    if (!open && pngUrl) {
      URL.revokeObjectURL(pngUrl);
      setPngUrl(null);
    }
  }, [open, pngUrl]);

  async function download() {
    if (!pngUrl) return;
    if(isNative()){try{const blob=await fetch(pngUrl).then(r=>r.blob());const base64=await new Promise<string>((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(String(f.result));f.onerror=reject;f.readAsDataURL(blob);});await cabin.saveCard({base64});alert("分享卡已保存到系统相册。");}catch(e){alert("保存失败，请重试。");}return;}
    const a = document.createElement("a");
    a.href = pngUrl;
    const themeName = THEME_LIST.find((t) => t.id === theme)?.name ?? theme;
    a.download = `philosophy-cabin-${themeName}-${new Date()
      .toISOString()
      .slice(0, 10)}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function copy() {
    if (!pngUrl) return;
    if(isNative()){try{const blob=await fetch(pngUrl).then(r=>r.blob());const base64=await new Promise<string>((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(String(f.result));f.onerror=reject;f.readAsDataURL(blob);});await cabin.shareCard({base64});}catch(e){alert("分享失败，请尝试保存到相册后分享。");}return;}
    try {
      const blob = await fetch(pngUrl).then((r) => r.blob());
      // @ts-ignore ClipboardItem 类型在部分浏览器不完全
      if (typeof ClipboardItem !== "undefined") {
        // @ts-ignore 同上
        const item = new ClipboardItem({ "image/png": blob });
        // @ts-ignore
        await navigator.clipboard.write([item]);
        alert("已复制到剪贴板,可直接粘贴到微信 / 微博 / 小红书。");
      } else {
        await navigator.clipboard.writeText(pngUrl);
        alert("已复制图片链接(浏览器可能限制,推荐直接下载)。");
      }
    } catch {
      alert("当前浏览器不支持图片复制,请用「下载」按钮。");
    }
  }

  return (
    <>
      <div className="flex flex-col items-end gap-3">
        {/* 色板选择器 */}
        <div className="flex items-center gap-2">
          <Palette className="h-3.5 w-3.5 text-ink-mute" />
          <span className="text-[10px] tracking-[0.3em] text-ink-mute">
            纸面色
          </span>
          <div className="flex items-center gap-1.5">
            {THEME_LIST.map((t) => {
              const active = t.id === theme;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTheme(t.id)}
                  aria-label={t.name}
                  title={t.name}
                  className={
                    "relative h-7 w-7 rounded-full border transition-all " +
                    (active
                      ? "border-vermilion ring-2 ring-vermilion/30 scale-110"
                      : "border-ink/20 hover:border-ink/40")
                  }
                  style={{
                    background:
                      t.id === "rice"
                        ? "#3A2E25"
                        : t.id === "jade"
                        ? "#2F3A3C"
                        : t.id === "twilight"
                        ? "#1F2A38"
                        : "#13110F",
                  }}
                >
                  {t.id !== "rice" && (
                    <span className="absolute inset-0 flex items-center justify-center text-[8px] text-paper/80">
                      ●
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-ink-soft hidden sm:inline">
            {THEME_LIST.find((t) => t.id === theme)?.name}
          </span>
        </div>

        {/* 主按钮 */}
        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-sm bg-vermilion px-4 py-2 text-sm font-medium text-paper shadow-vintage hover:bg-vermilion/90 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Share2 className="h-4 w-4" />
          )}
          {loading
            ? phase === "summarize"
              ? "整理卡片中…"
              : "正在渲染…"
            : "生成分享卡"}
        </button>
      </div>

      {error && (
        <p className="mt-2 text-xs text-vermilion">{error}</p>
      )}

      {open && pngUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-2 border-ink/30 bg-paper-warm p-5 shadow-vintage"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="关闭"
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-mute hover:bg-paper-2 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mb-3">
              <div className="text-[10px] tracking-[0.5em] text-ink-mute">
                我的 · 分享卡 · {THEME_LIST.find((t) => t.id === theme)?.name}
              </div>
              <h3 className="text-brush text-xl text-ink">
                带走这一页
              </h3>
              <p className="mt-1 text-xs text-ink-soft">
                800×1200 PNG,可保存到相册或直接粘贴到朋友圈、小红书、微博。
              </p>
            </div>

            {/* 预览 */}
            <div className="flex justify-center bg-paper-2/40 p-3 rounded-md">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pngUrl}
                alt="分享卡预览"
                className="max-h-[68vh] w-auto rounded shadow-vintage"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={copy}
                className="inline-flex items-center gap-1 rounded-sm border border-ink/20 bg-paper px-3 py-2 text-xs text-ink-soft hover:bg-paper-2"
              >
                <ImageIcon className="h-3.5 w-3.5" /> 分享图片
              </button>
              <button
                type="button"
                onClick={download}
                className="inline-flex items-center gap-1 rounded-sm bg-vermilion px-3 py-2 text-xs text-paper hover:bg-vermilion/90"
              >
                <Download className="h-3.5 w-3.5" /> 保存到相册
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
