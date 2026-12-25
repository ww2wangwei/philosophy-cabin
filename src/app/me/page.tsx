"use client";
import { apiFetch } from "@/lib/api-client";
import { cabin,isNative } from "@/lib/native-bridge";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  useBookmarks,
  useBookmarkedQuotes,
  useRecentConversations,
  useKnowledgeCards,
  useRemoveKnowledgeCard,
  useUpdateKnowledgeCard,
  clearAllUserData,
  exportAllData,
  importAllData,
} from "@/lib/user-store";
import type { KnowledgeCard } from "@/lib/user-store";
import { getAllPhilosophers, getPhilosopherById } from "@/lib/philosophy";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import PhilosophyOnePager from "@/components/PhilosophyOnePager";
import ShareCardButton from "@/components/ShareCardButton";
import {
  ArrowRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  FileDown,
  MessageCircle,
  Quote,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";

function timeAgo(ts: number): string {
  if (!ts) return "";
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} 小时前`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} 天前`;
  const date = new Date(ts);
  return `${date.getMonth() + 1}-${date.getDate()}`;
}

function Preview({ text }: { text: string }) {
  const trimmed = text.trim();
  if (!trimmed) return <span className="text-ink-mute">…</span>;
  return (
    <span className="line-clamp-2 font-serif text-sm leading-relaxed text-ink-soft">
      {trimmed}
    </span>
  );
}

export default function MePage() {
  const [view,setView]=useState("overview");
  const [bookmarks, setBookmarks] = useBookmarks();
  const [quotes, setQuotes] = useBookmarkedQuotes();
  const { data: recent, loaded } = useRecentConversations();
  const [cards, setCards] = useKnowledgeCards();
  const removeCard = useRemoveKnowledgeCard();
  const updateCard = useUpdateKnowledgeCard();
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [summarizing, setSummarizing] = useState<Record<string, boolean>>({});
  const all = getAllPhilosophers();
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  // 进页时在本地为没有摘要的卡片生成节选，不上传笔记。
  useEffect(() => {
    if (!hydrated) return;
    const need = cards.filter(
      (c) => !c.summary && !summarizing[c.id] && c.text.trim().length > 0
    );
    if (need.length === 0) return;
    for (const c of need) {
      setSummarizing((s) => ({ ...s, [c.id]: true }));
      apiFetch("/api/summarize-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: c.text, philosopherId: c.philosopherId }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (data?.ok && data.summary) {
            updateCard(c.id, {
              summary: { ...data.summary, at: Date.now() },
            });
          }
        })
        .catch(() => {})
        .finally(() => {
          setSummarizing((s) => ({ ...s, [c.id]: false }));
        });
    }
    // 只在 hydrated 后第一次跑;cards 变化(收藏新条目)由 ChatBox 流程各自触发
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, cards.length]);

  // 笔记聚合(基于 hooks,SSR 安全)
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  useEffect(() => {
    const map: Record<string, string> = {};
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith("philosophy-cabin.note.v1.")) continue;
      const id = k.slice("philosophy-cabin.note.v1.".length);
      const v = window.localStorage.getItem(k) || "";
      if (v.trim()) map[id] = v;
    }
    setNoteMap(map);
  }, [quotes, recent]); // 当 quotes/recent 变化时,笔记展示区也会重读

  const noteItems = useMemo(
    () =>
      Object.entries(noteMap)
        .map(([id, note]) => ({ p: getPhilosopherById(id), note }))
        .filter(
          (x): x is { p: NonNullable<ReturnType<typeof getPhilosopherById>>; note: string } =>
            !!x.p
        ),
    [noteMap]
  );

  function removeBookmark(id: string) {
    setBookmarks(bookmarks.filter((b) => b !== id));
  }
  function removeQuote(philosopherId: string, quoteIndex: number) {
    setQuotes(
      quotes.filter(
        (q) => !(q.philosopherId === philosopherId && q.quoteIndex === quoteIndex)
      )
    );
  }

  function purgeAll() {
    const msg =
      "确认清空以下本地数据?\n\n" +
      "✗ 对话历史\n" +
      "✗ 聊过次数\n" +
      "✗ 笔记\n" +
      "✗ 设置(API key、主题)\n\n" +
      "以下内容会被保留(珍贵):\n" +
      "✓ 自我签名\n" +
      "✓ 知识卡片\n" +
      "✓ 收藏的哲人\n" +
      "✓ 收藏的语录\n\n" +
      "如果想全部清空,请先用「导出 JSON」备份。";
    if (!confirm(msg)) return;
    clearAllUserData();
    location.reload();
  }

  async function downloadBackup() {
    const payload = exportAllData();
    const json = JSON.stringify(payload, null, 2);
    if(isNative()){try{await cabin.saveDocument({name:"哲学小屋-备份-"+new Date().toISOString().slice(0,10)+".json",mime:"application/json",text:json});alert("备份已保存到你选定的位置。");}catch(e){alert("未保存备份。");}return;}
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `philosophy-cabin-backup-${date}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function importBackupFromFile(file: File) {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const res = importAllData(text);
      if (!res.ok) {
        alert("导入失败:" + (res.error ?? "未知错误"));
        return;
      }
      alert(`已恢复 ${res.count} 项数据,页面将刷新。`);
      location.reload();
    };
    reader.onerror = () => alert("文件读取失败");
    reader.readAsText(file, "utf-8");
  }

  /** 导出单张知识卡片为 .txt(纯文本,适配任何编辑器) */
  async function exportSingleCard(c: KnowledgeCard) {
    const lines: string[] = [];
    lines.push(`「${c.summary?.headline || "一页哲学"}」`);
    lines.push("");
    if (c.summary?.oneLine) {
      lines.push(`「${c.summary.oneLine}」`);
      lines.push("");
    }
    lines.push(`—— ${c.philosopherName}`);
    lines.push(
      `收藏于 ${new Date(c.savedAt).toLocaleString("zh-CN", {
        hour12: false,
      })}`
    );
    lines.push("");
    lines.push("─".repeat(24));
    lines.push("");
    if (c.summary?.points?.length) {
      lines.push("要点:");
      for (const pt of c.summary.points) lines.push(`· ${pt}`);
      lines.push("");
      lines.push("─".repeat(24));
      lines.push("");
    }
    lines.push("原文:");
    lines.push(c.text);
    lines.push("");
    lines.push("─".repeat(24));
    lines.push("哲学小屋 · Philosophy Cabin");

    if(isNative()){try{await cabin.saveDocument({name:"哲学小屋-"+c.philosopherName.replace(/[\\/:*?"<>|]/g,"")+"-"+new Date(c.savedAt).toISOString().slice(0,10)+".txt",mime:"text/plain",text:lines.join("\n")});alert("知识卡已保存。");}catch(e){alert("未保存知识卡。");}return;}
    const blob = new Blob([lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date(c.savedAt).toISOString().slice(0, 10);
    // 文件名去掉空格/特殊字符
    const safeName = c.philosopherName.replace(/[\\/:*?"<>|]/g, "");
    a.href = url;
    a.download = `哲学小屋-${safeName}-${date}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="profile-page" data-view={view}>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[10px] tracking-[0.5em] text-ink-mute">我的</div>
          <h1 className="mt-2 text-brush text-3xl sm:text-5xl text-ink">
            <span className="text-vermilion">我</span>的小屋
          </h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-ink-soft">
            你收藏的、写下的、与之对谈过的——都记在这。
          </p>
        </div>
        <ShareCardButton />
      </header>

      <div className="profile-tabs filter-row" role="tablist" aria-label="我的内容">{[{id:"overview",label:"概览"},{id:"history",label:"对话"},{id:"favorites",label:"收藏"},{id:"cards",label:"卡片"},{id:"notes",label:"笔记"},{id:"data",label:"备份"}].map(t=><button key={t.id} role="tab" aria-selected={view===t.id} className={view===t.id?"filter-chip selected":"filter-chip"} onClick={()=>setView(t.id)}>{t.label}</button>)}</div>
      {!hydrated && <p className="text-sm text-ink-mute">读取本地数据…</p>}

      {hydrated && (
        <>
          {/* === 哲学一页(签名 + 看板 + 哲人时间线) === */}
          <div className="profile-section profile-overview"><PhilosophyOnePager /></div>

          {/* === 对话历史时间线 === */}
          <section className="profile-section profile-history mt-10">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-brush text-2xl text-ink">对话历史</h2>
              <span className="text-[10px] tracking-[0.3em] text-ink-mute">
                按最近一次排序
              </span>
            </div>
            {!loaded && (
              <p className="text-sm text-ink-mute">读取中…</p>
            )}
            {loaded && recent.length === 0 && (
              <p className="text-sm text-ink-soft">
                还没有对话记录。从
                <Link
                  href="/chat/zhuangzi"
                  className="ml-1 text-vermilion underline"
                >
                  与庄子对谈
                </Link>
                开始吧。
              </p>
            )}
            {loaded && recent.length > 0 && (
              <ul className="space-y-3">
                {recent.map((r) => {
                  const p = getPhilosopherById(r.philosopherId);
                  if (!p) return null;
                  return (
                    <li
                      key={r.philosopherId}
                      className="rounded-xl border-2 border-ink/12 bg-paper-warm p-4 shadow-ink-soft transition-colors hover:bg-paper"
                    >
                      <div className="flex items-start gap-4">
                        <PhilosopherAvatar p={p} size="lg" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <div>
                              <Link
                                href={`/chat/${p.id}`}
                                className="text-brush text-lg text-ink hover:text-vermilion"
                              >
                                与{p.name}
                              </Link>
                              <span className="ml-2 text-[10px] tracking-[0.3em] text-ink-mute">
                                {p.era} · {p.school}
                              </span>
                            </div>
                            <div className="text-[10px] tracking-[0.3em] text-ink-mute shrink-0">
                              {timeAgo(r.updatedAt)} · {r.messageCount} 条
                            </div>
                          </div>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-md border border-ink/10 bg-paper p-2.5">
                              <div className="text-[10px] tracking-[0.3em] text-ink-mute">
                                你最近问
                              </div>
                              <Preview text={r.lastUserMsg} />
                            </div>
                            <div className="rounded-md border border-ink/10 bg-paper p-2.5">
                              <div className="text-[10px] tracking-[0.3em] text-ink-mute">
                                {p.name}答
                              </div>
                              <Preview text={r.lastAssistantMsg} />
                            </div>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <Link
                              href={`/chat/${p.id}`}
                              className="inline-flex items-center gap-1 rounded-sm bg-vermilion px-3 py-1 text-xs text-paper hover:bg-vermilion/90"
                            >
                              <MessageCircle className="h-3 w-3" /> 续聊 →
                            </Link>
                            <Link
                              href={`/philosophers/${p.id}`}
                              className="inline-flex items-center gap-1 rounded-sm border border-ink/20 bg-paper px-3 py-1 text-xs text-ink-soft hover:bg-paper-2"
                            >
                              简介 →
                            </Link>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* === 收藏的语录 === */}
          <section className="profile-section profile-favorites mt-10">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-brush text-2xl text-ink">
                <Quote className="inline h-5 w-5 -translate-y-0.5 text-vermilion" />
                <span className="ml-2">收藏的语录</span>
              </h2>
              <span className="text-[10px] tracking-[0.3em] text-ink-mute">
                {quotes.length} 条
              </span>
            </div>
            {quotes.length === 0 ? (
              <p className="text-sm text-ink-soft">
                在哲人详情页「他/她最常说」旁点 ❤ 即可收藏。
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {quotes.map((q) => {
                  const p = getPhilosopherById(q.philosopherId);
                  if (!p) return null;
                  const text = p.quotes[q.quoteIndex];
                  if (!text) return null;
                  return (
                    <li
                      key={`${q.philosopherId}::${q.quoteIndex}`}
                      className="group relative rounded-xl border-2 border-ink/12 bg-paper-2/70 p-4 shadow-ink-soft"
                    >
                      <button
                        type="button"
                        onClick={() => removeQuote(q.philosopherId, q.quoteIndex)}
                        aria-label="移除收藏"
                        className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-mute opacity-0 transition-opacity hover:bg-vermilion/10 hover:text-vermilion group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <div className="flex items-center gap-2">
                        <PhilosopherAvatar p={p} size="xs" />
                        <Link
                          href={`/philosophers/${p.id}`}
                          className="text-brush text-sm text-ink hover:text-vermilion"
                        >
                          {p.name}
                        </Link>
                        <span className="text-[10px] tracking-[0.3em] text-ink-mute">
                          {p.era}
                        </span>
                      </div>
                      <p className="mt-3 border-l-2 border-vermilion pl-3 font-serif italic leading-relaxed text-ink-soft">
                        「{text}」
                      </p>
                      <div className="mt-2 text-[10px] tracking-[0.3em] text-ink-mute">
                        收藏于 {timeAgo(q.savedAt)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* === 收藏的哲学家 === */}
          <section className="profile-section profile-favorites mt-10">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-brush text-2xl text-ink">
                <Bookmark className="inline h-5 w-5 -translate-y-0.5 text-vermilion" />
                <span className="ml-2">收藏的哲人</span>
              </h2>
              <span className="text-[10px] tracking-[0.3em] text-ink-mute">
                {bookmarks.length} 位
              </span>
            </div>
            {bookmarks.length === 0 ? (
              <p className="text-sm text-ink-soft">
                在哲人详情页右上角点「收藏」会出现在这里。
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {bookmarks.map((id) => {
                  const p = getPhilosopherById(id);
                  if (!p) return null;
                  return (
                    <li
                      key={id}
                      className="group relative rounded-xl border border-ink/10 bg-paper-warm p-3"
                    >
                      <button
                        type="button"
                        onClick={() => removeBookmark(id)}
                        aria-label="移除收藏"
                        className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-mute opacity-0 transition-opacity hover:bg-vermilion/10 hover:text-vermilion group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                      <Link
                        href={`/philosophers/${p.id}`}
                        className="flex items-center gap-3 hover:text-vermilion"
                      >
                        <PhilosopherAvatar p={p} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="text-brush text-base text-ink truncate">
                            {p.name}
                          </div>
                          <div className="text-[10px] tracking-[0.3em] text-ink-mute truncate">
                            {p.era} · {p.school}
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-ink-mute" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* === 知识卡片(对话里收藏的精彩回答) === */}
          <section className="profile-section profile-cards mt-10">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-brush text-2xl text-ink">
                <Bookmark className="inline h-5 w-5 -translate-y-0.5 text-vermilion" />
                <span className="ml-2">知识卡片</span>
              </h2>
              <span className="text-[10px] tracking-[0.3em] text-ink-mute">
                {cards.length} 张
              </span>
            </div>
            {cards.length === 0 ? (
              <p className="text-sm text-ink-soft">
                在对话页的 AI 回答下方点「收藏」按钮,精彩的句子会沉淀成知识卡片。
              </p>
            ) : (
              <ul className="grid gap-5 lg:grid-cols-2">
                {cards.map((c) => {
                  const p = getPhilosopherById(c.philosopherId);
                  return (
                    <li
                      key={c.id}
                      className="group relative bg-paper-warm shadow-ink-soft hover:shadow-vintage transition-shadow"
                    >
                      {/* 右上角悬浮删除按钮(永远可见,点击触发确认弹窗) */}
                      <button
                        type="button"
                        onClick={() => setPendingDeleteId(c.id)}
                        aria-label="删除该知识卡片"
                        title="删除"
                        className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-vermilion/30 bg-paper text-vermilion/70 transition-all hover:bg-vermilion hover:text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion/40"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>

                      {/* 顶部装饰线 + 左右朱砂点 */}
                      <div className="relative h-px bg-ink/15">
                        <span className="absolute left-3 -top-1 h-2 w-2 rounded-full bg-vermilion/80" />
                        <span className="absolute right-3 -top-1 h-2 w-2 rounded-full bg-vermilion/80" />
                      </div>

                      {/* 左侧朱砂边线 */}
                      <span
                        aria-hidden
                        className="pointer-events-none absolute left-0 top-0 bottom-0 w-1 bg-vermilion/70"
                      />

                      <div className="px-6 py-5 sm:px-7 sm:py-6">
                        {/* 头部:头像 + 名字 + 学派 + 时间 */}
                        <div className="flex items-start gap-3">
                          {p && <PhilosopherAvatar p={p} size="sm" />}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline gap-2">
                              <span className="text-brush text-lg text-ink">
                                {c.philosopherName}
                              </span>
                              {p && (
                                <span className="text-[10px] tracking-[0.3em] text-ink-mute truncate">
                                  {p.era}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[10px] tracking-[0.3em] text-ink-mute">
                              {p?.school}
                              <span className="mx-1.5 text-ink-mute/40">·</span>
                              收藏于 {timeAgo(c.savedAt)}
                            </div>
                          </div>
                        </div>

                        {/* 正文 —— 优先显示 AI 摘要,否则回退到原文 */}
                        {c.summary ? (
                          <div className="relative mt-5">
                            {/* 主标题 */}
                            <h3 className="font-serif text-2xl leading-tight text-ink">
                              {c.summary.headline}
                            </h3>
                            <span
                              aria-hidden
                              className="mt-3 block h-[2px] w-10 bg-vermilion/70"
                            />
                            {/* 一句话金句 */}
                            {c.summary.oneLine && (
                              <p className="mt-4 font-serif text-[15px] italic leading-relaxed text-ink">
                                「{c.summary.oneLine}」
                              </p>
                            )}
                            {/* 要点列表 */}
                            {c.summary.points?.length > 0 && (
                              <ul className="mt-4 space-y-2">
                                {c.summary.points.map((pt, i) => (
                                  <li
                                    key={i}
                                    className="flex gap-2 text-[13px] leading-relaxed text-ink-soft"
                                  >
                                    <span
                                      aria-hidden
                                      className="mt-[7px] inline-block h-[5px] w-[5px] shrink-0 rounded-[1px] bg-vermilion/80"
                                    />
                                    <span>{pt}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                            {/* 摘要出处标注 */}
                            <div className="mt-3 inline-flex items-center gap-1 text-[10px] tracking-[0.3em] text-ink-mute/70">
                              <Sparkles className="h-3 w-3" />
                              <span>本地摘录 · 原文可展开</span>
                            </div>
                          </div>
                        ) : (
                          <div className="relative mt-5">
                            <span
                              aria-hidden
                              className="absolute -left-1 -top-3 select-none font-serif text-4xl leading-none text-vermilion/30"
                            >
                              “
                            </span>
                            <p className="pl-3 pr-2 whitespace-pre-wrap font-serif text-[15px] leading-loose text-ink-soft">
                              {summarizing[c.id] ? (
                                <span className="inline-flex items-center gap-2 text-ink-mute">
                                  <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                                  正在整理本地摘录…
                                </span>
                              ) : (
                                c.text
                              )}
                            </p>
                          </div>
                        )}

                        {/* 可折叠的原文(有摘要时才显示) */}
                        {c.summary && (
                          <div className="mt-4 border-t border-ink/10 pt-3">
                            <button
                              type="button"
                              onClick={() =>
                                setExpanded((s) => ({
                                  ...s,
                                  [c.id]: !s[c.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 text-[10px] tracking-[0.3em] text-ink-mute hover:text-ink"
                            >
                              {expanded[c.id] ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                              {expanded[c.id] ? "收起原文" : "展开原文"}
                            </button>
                            {expanded[c.id] && (
                              <div className="relative mt-3">
                                <span
                                  aria-hidden
                                  className="absolute -left-1 -top-2 select-none font-serif text-3xl leading-none text-vermilion/25"
                                >
                                  “
                                </span>
                                <p className="pl-3 whitespace-pre-wrap font-serif text-[13px] leading-relaxed text-ink-soft/90 line-clamp-[14]">
                                  {c.text}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* 底部细线 + 操作区 */}
                        <div className="mt-5 flex items-center gap-4 border-t border-ink/10 pt-3 text-[10px] tracking-[0.3em] text-ink-mute">
                          {p && (
                            <Link
                              href={`/chat/${p.id}`}
                              className="hover:text-ink transition-colors"
                            >
                              ↗ 与{c.philosopherName}续聊
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (
                                typeof window !== "undefined" &&
                                navigator.clipboard
                              ) {
                                navigator.clipboard
                                  .writeText(c.text)
                                  .catch(() => {});
                              }
                            }}
                            className="hover:text-ink transition-colors"
                            aria-label="复制文本"
                          >
                            复制
                          </button>
                          <button
                            type="button"
                            onClick={() => exportSingleCard(c)}
                            className="inline-flex items-center gap-1 hover:text-ink transition-colors"
                            aria-label="导出该卡片"
                            title="下载为 .txt 文件"
                          >
                            <FileDown className="h-3 w-3" />
                            导出
                          </button>
                          <span className="ml-auto flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPendingDeleteId(c.id)}
                              aria-label="删除该卡片"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-ink-mute transition-colors hover:bg-vermilion/10 hover:text-vermilion focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vermilion/40"
                              title="删除"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>删除</span>
                            </button>
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* 删除确认弹窗 */}
            {pendingDeleteId && (
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-card-title"
                className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 backdrop-blur-sm p-4"
                onClick={() => setPendingDeleteId(null)}
              >
                <div
                  className="w-full max-w-sm rounded-2xl border-2 border-ink/30 bg-paper-warm p-6 shadow-vintage"
                  onClick={(e) => e.stopPropagation()}
                >
                  <h3
                    id="delete-card-title"
                    className="text-brush text-lg text-ink"
                  >
                    删除这张知识卡片?
                  </h3>
                  <p className="mt-2 text-sm text-ink-soft">
                    删除后无法恢复。
                    {(() => {
                      const c = cards.find((x) => x.id === pendingDeleteId);
                      return c ? (
                        <span className="mt-2 block line-clamp-2 font-serif italic text-ink/70">
                          「{c.text}」
                        </span>
                      ) : null;
                    })()}
                  </p>
                  <div className="mt-5 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setPendingDeleteId(null)}
                      className="rounded-sm border border-ink/20 bg-paper px-3 py-2 text-xs text-ink-soft hover:bg-paper-2"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        removeCard(pendingDeleteId);
                        setPendingDeleteId(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-sm bg-vermilion px-3 py-2 text-xs text-paper hover:bg-vermilion/90"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      删除
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* === 我的笔记 === */}
          <section className="profile-section profile-notes mt-10">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-brush text-2xl text-ink">
                <Edit3 className="inline h-5 w-5 -translate-y-0.5 text-vermilion" />
                <span className="ml-2">我的笔记</span>
              </h2>
              <span className="text-[10px] tracking-[0.3em] text-ink-mute">
                {noteItems.length} 篇
              </span>
            </div>
            {noteItems.length === 0 ? (
              <p className="text-sm text-ink-soft">
                还没有写笔记。在哲人详情页点「写笔记」即可。
              </p>
            ) : (
              <ul className="grid gap-4 lg:grid-cols-2">
                {noteItems.map(({ p, note }) => (
                  <li
                    key={p.id}
                    className="rounded-xl border-2 border-ink/15 bg-paper-2/70 p-4 shadow-ink-soft"
                  >
                    <div className="flex items-center gap-3">
                      <PhilosopherAvatar p={p} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="text-brush text-base text-ink truncate">
                          {p.name}
                        </div>
                        <div className="text-[10px] tracking-[0.3em] text-ink-mute truncate">
                          {p.era} · {p.school}
                        </div>
                      </div>
                      <Link
                        href={`/philosophers/${p.id}`}
                        className="text-xs text-vermilion hover:underline"
                      >
                        改 →
                      </Link>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap font-serif text-sm leading-relaxed text-ink-soft">
                      {note}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* === 数据管理(导出 / 导入 / 清空) === */}
          <section className="profile-section profile-data mt-12 rounded-xl border border-ink/15 bg-paper-2/70 p-5">
            <h3 className="text-brush text-base text-ink">数据管理</h3>
            <p className="mt-1 text-xs text-ink-soft">
              所有数据存在你的手机本地。
              建议定期「导出 JSON」当备份,更换手机时再用「导入 JSON」恢复。
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={downloadBackup}
                className="inline-flex items-center gap-2 rounded-sm border border-ink/20 bg-paper px-4 py-2 text-sm text-ink-soft hover:bg-paper-2"
              >
                <Download className="h-4 w-4" />
                导出 JSON
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-ink/20 bg-paper px-4 py-2 text-sm text-ink-soft hover:bg-paper-2">
                <Upload className="h-4 w-4" />
                导入 JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) importBackupFromFile(f);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div className="mt-5 border-t border-ink/10 pt-4">
              <p className="text-xs text-ink-soft">
                点击「清空」会清除<span className="text-vermilion">对话历史、聊过次数、笔记、设置</span>;
                <span className="text-ink">自我签名、知识卡片、收藏的哲人 / 语录</span>会保留。
              </p>
              <button
                type="button"
                onClick={purgeAll}
                className="mt-3 inline-flex items-center gap-2 rounded-sm border border-vermilion/40 bg-paper px-4 py-2 text-sm text-vermilion hover:bg-vermilion/10"
              >
                <Trash2 className="h-4 w-4" />
                清空(保留珍贵数据)
              </button>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
