"use client";
import { useCallback, useEffect, useState } from "react";
import { useLocalStorage } from "@/lib/use-local-storage";
import type { ChatMessage } from "@/lib/philosophy";

// === 对话历史 =================================================

const HISTORY_KEY_PREFIX = "philosophy-cabin.chat-history.v1.";

export type ChatHistory = {
  messages: ChatMessage[];
  updatedAt: number;
};

export function useChatHistory(philosopherId: string) {
  return useLocalStorage<ChatHistory>(
    HISTORY_KEY_PREFIX + philosopherId,
    { messages: [], updatedAt: 0 }
  );
}

// === 收藏的哲学家 ============================================

const BOOKMARKS_KEY = "philosophy-cabin.bookmarks.v1";

export function useBookmarks() {
  return useLocalStorage<string[]>(BOOKMARKS_KEY, []);
}

export function isBookmarked(
  bookmarks: string[] | undefined,
  id: string
): boolean {
  return !!bookmarks?.includes(id);
}

// === 收藏的语录(quote) ======================================
// 语录以 "<philosopherId>::<quoteIndex>" 形式存储

const QUOTES_KEY = "philosophy-cabin.quotes.v1";

export type BookmarkedQuote = {
  philosopherId: string;
  quoteIndex: number;
  // 收藏时间
  savedAt: number;
};

export function useBookmarkedQuotes() {
  return useLocalStorage<BookmarkedQuote[]>(QUOTES_KEY, []);
}

export function quoteKey(philosopherId: string, quoteIndex: number) {
  return `${philosopherId}::${quoteIndex}`;
}

export function isQuoteBookmarked(
  list: BookmarkedQuote[] | undefined,
  philosopherId: string,
  quoteIndex: number
): boolean {
  return !!list?.some(
    (q) => q.philosopherId === philosopherId && q.quoteIndex === quoteIndex
  );
}

export function useToggleQuote() {
  const [list, setList] = useBookmarkedQuotes();
  return useCallback(
    (philosopherId: string, quoteIndex: number) => {
      const exists = isQuoteBookmarked(list, philosopherId, quoteIndex);
      if (exists) {
        setList(
          list.filter(
            (q) =>
              !(q.philosopherId === philosopherId && q.quoteIndex === quoteIndex)
          )
        );
      } else {
        setList([
          ...list,
          { philosopherId, quoteIndex, savedAt: Date.now() },
        ]);
      }
    },
    [list, setList]
  );
}

// === 知识卡片(从对话中收藏的精彩回答) =====================

export type KnowledgeCard = {
  id: string;            // uuid 或时间戳
  text: string;          // 完整回答文本
  philosopherId: string; // 来自哪一位
  philosopherName: string;
  chatId?: string;       // 对话 id(可选,用于关联)
  savedAt: number;       // 收藏时间戳
  /** 用户可选标注,例如"这段话关于自由意志" */
  note?: string;
  /** AI 提炼出的摘要(可选,有就优先显示) */
  summary?: {
    headline: string;   // 6-14 字主标题
    oneLine: string;    // 20-40 字金句
    points: string[];   // 2-4 条要点
    at: number;         // 摘要生成时间
  };
};

const CARDS_KEY = "philosophy-cabin.cards.v1";

export function useKnowledgeCards() {
  return useLocalStorage<KnowledgeCard[]>(CARDS_KEY, []);
}

export function useSaveKnowledgeCard() {
  const [list, setList] = useKnowledgeCards();
  return useCallback(
    (input: Omit<KnowledgeCard, "id" | "savedAt"> & { id?: string }) => {
      const card: KnowledgeCard = {
        ...input,
        id: input.id ?? `card_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        savedAt: Date.now(),
      };
      // 去重:相同哲学家 + 相同文本 → 不重复添加,只更新时间
      setList((prev) => {
        const dup = prev.findIndex(
          (c) => c.philosopherId === card.philosopherId && c.text === card.text
        );
        if (dup >= 0) {
          const next = [...prev];
          next[dup] = { ...next[dup], savedAt: card.savedAt };
          return next;
        }
        return [card, ...prev];
      });
      return card;
    },
    [setList]
  );
}

export function useRemoveKnowledgeCard() {
  const [list, setList] = useKnowledgeCards();
  return useCallback(
    (id: string) => {
      setList((prev) => prev.filter((c) => c.id !== id));
    },
    [setList]
  );
}

export function useUpdateKnowledgeCard() {
  const [, setList] = useKnowledgeCards();
  return useCallback(
    (
      id: string,
      patch: Partial<Pick<KnowledgeCard, "summary" | "note">>
    ) => {
      setList((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...patch } : c))
      );
    },
    [setList]
  );
}

export function useIsCardSaved(text: string, philosopherId: string) {
  const [list] = useKnowledgeCards();
  return list.some(
    (c) => c.philosopherId === philosopherId && c.text === text
  );
}

// === 笔记 ====================================================

const NOTE_KEY_PREFIX = "philosophy-cabin.note.v1.";

export function useNote(philosopherId: string) {
  return useLocalStorage<string>(
    NOTE_KEY_PREFIX + philosopherId,
    ""
  );
}

// === 问过(计数) ===============================================

const ASKED_KEY = "philosophy-cabin.asked.v1";

export function useAsked() {
  return useLocalStorage<Record<string, number>>(ASKED_KEY, {});
}

export function useMarkAsked() {
  const [asked, setAsked] = useAsked();
  return useCallback(
    (id: string) => {
      setAsked((prev) => ({ ...prev, [id]: (prev[id] ?? 0) + 1 }));
    },
    [setAsked]
  );
}

// === 自我签名(一行小传) =====================================

const BIO_KEY = "philosophy-cabin.bio.v1";

export function useSelfBio() {
  return useLocalStorage<string>(BIO_KEY, "");
}

// === 最近对话索引(汇总所有 philosopherId 的最后一条消息) ===
// 这个 hook 不写新数据,只是把分散在各 key 里的 history 合并成
// 一个「哲学家 → { updatedAt, lastUserMsg, lastAssistantMsg }」的列表。
// SSR 安全:只在 client 端 mount 后读 localStorage。

export type RecentConv = {
  philosopherId: string;
  updatedAt: number;
  lastUserMsg: string;
  lastAssistantMsg: string;
  messageCount: number;
};

export function useRecentConversations(): {
  data: RecentConv[];
  loaded: boolean;
} {
  const [data, setData] = useState<RecentConv[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const all: RecentConv[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(HISTORY_KEY_PREFIX)) continue;
      try {
        const raw = window.localStorage.getItem(k);
        if (!raw) continue;
        const obj = JSON.parse(raw) as ChatHistory;
        if (!obj.messages || obj.messages.length === 0) continue;
        const philosopherId = k.slice(HISTORY_KEY_PREFIX.length);
        const userMsgs = obj.messages.filter((m) => m.role === "user");
        const assistantMsgs = obj.messages.filter(
          (m) => m.role === "assistant"
        );
        const lastUserMsg = userMsgs.length
          ? userMsgs[userMsgs.length - 1].content
          : "";
        const lastAssistantMsg = assistantMsgs.length
          ? assistantMsgs[assistantMsgs.length - 1].content
          : "";
        all.push({
          philosopherId,
          updatedAt: obj.updatedAt ?? 0,
          lastUserMsg,
          lastAssistantMsg,
          messageCount: obj.messages.length,
        });
      } catch {
        // 忽略损坏的项
      }
    }
    all.sort((a, b) => b.updatedAt - a.updatedAt);
    setData(all);
    setLoaded(true);
  }, []);

  return { data, loaded };
}

// === 全清(用于设置页 / 个人中心) ============================

import { clearStorageKey } from "@/lib/use-local-storage";

// 清空时跳过这些 key(「珍贵」内容,丢了心疼)
const PRESERVE_KEYS: ReadonlySet<string> = new Set([
  "philosophy-cabin.bio.v1",       // 自我签名
  "philosophy-cabin.cards.v1",      // 知识卡片
  "philosophy-cabin.bookmarks.v1",  // 收藏的哲人(也留着吧)
  "philosophy-cabin.quotes.v1",     // 收藏的语录(也留着吧)
]);

export function clearAllUserData() {
  if (typeof window === "undefined") return;
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (k && k.startsWith("philosophy-cabin.")) keys.push(k);
  }
  keys.forEach((k) => {
    if (!PRESERVE_KEYS.has(k)) clearStorageKey(k);
  });
}

// === 导出 / 导入(真持久化:跨设备、防清空) ===================

const EXPORT_VERSION = 1;

export type ExportPayload = {
  version: number;
  exportedAt: number;
  app: string;
  data: Record<string, unknown>;
};

/** 抓所有 philosophy-cabin.* 的数据打包成对象。 */
function snapshotAll(): Record<string, unknown> {
  if (typeof window === "undefined") return {};
  const out: Record<string, unknown> = {};
  for (let i = 0; i < window.localStorage.length; i++) {
    const k = window.localStorage.key(i);
    if (!k || !k.startsWith("philosophy-cabin.")||k.startsWith("philosophy-cabin.settings.")) continue;
    const raw = window.localStorage.getItem(k);
    if (raw == null) continue;
    try {
      out[k] = JSON.parse(raw);
    } catch {
      out[k] = raw;
    }
  }
  return out;
}

/** 抓快照并打包成可下载的 JSON 对象。 */
export function exportAllData(): ExportPayload {
  return {
    version: EXPORT_VERSION,
    exportedAt: Date.now(),
    app: "philosophy-cabin",
    data: snapshotAll(),
  };
}

/** 把 JSON 文本解析并写回 localStorage。返回被恢复的 key 数。 */
export function importAllData(text: string): {
  ok: boolean;
  count: number;
  error?: string;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return {
      ok: false,
      count: 0,
      error: "JSON 解析失败:" + (e instanceof Error ? e.message : "unknown"),
    };
  }
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, count: 0, error: "文件不是有效的 JSON 对象" };
  }
  const obj = parsed as Record<string, unknown>;
  const data = obj.data;
  if (!data || typeof data !== "object") {
    return { ok: false, count: 0, error: "缺少 data 字段" };
  }
  if (obj.app && obj.app !== "philosophy-cabin") {
    return { ok: false, count: 0, error: "这份备份不是来自哲学小屋" };
  }
  let count = 0;
  for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
    if (!k.startsWith("philosophy-cabin.")||k.startsWith("philosophy-cabin.settings.")) continue;
    try {
      window.localStorage.setItem(k, JSON.stringify(v));
      count++;
    } catch {
      /* 单条失败不阻断其他 */
    }
  }
  return { ok: true, count };
}
