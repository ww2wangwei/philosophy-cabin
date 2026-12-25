"use client";
import { useState } from "react";
import Link from "next/link";
import { Bookmark, Edit3, MessageCircle, Quote } from "lucide-react";
import {
  useAsked,
  useBookmarks,
  useBookmarkedQuotes,
  useRecentConversations,
  useSelfBio,
} from "@/lib/user-store";
import { getAllPhilosophers, getPhilosopherById } from "@/lib/philosophy";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";

/**
 * 「我」的一页:签名 + 看板 + 已对谈哲人时间线。
 * 是哲学小屋「用户体系」的视觉锚点。
 */
export default function PhilosophyOnePager() {
  const [bio, setBio] = useSelfBio();
  const [bookmarks] = useBookmarks();
  const [quotes] = useBookmarkedQuotes();
  const [asked] = useAsked();
  const { data: recent, loaded } = useRecentConversations();
  const all = getAllPhilosophers();
  const [editingBio, setEditingBio] = useState(false);
  const [draftBio, setDraftBio] = useState("");

  const askedTotal = Object.values(asked).reduce((s, n) => s + (n ?? 0), 0);
  const chattedIds = recent.map((r) => r.philosopherId);
  const chattedPhilosophers = chattedIds
    .map((id) => getPhilosopherById(id))
    .filter((p): p is NonNullable<ReturnType<typeof getPhilosopherById>> => !!p);

  return (
    <div className="rounded-3xl border-2 border-ink/15 bg-paper-warm shadow-vintage overflow-hidden">
      {/* 顶部签名区 */}
      <div className="relative border-b border-ink/10 bg-paper-2/60 px-5 py-7 sm:px-8 sm:py-9">
        <div className="text-[10px] tracking-[0.5em] text-ink-mute">
          哲学小屋 · 我的一页
        </div>

        {!editingBio ? (
          <div className="mt-3 flex items-start gap-3">
            <h2 className="font-serif text-xl sm:text-2xl italic leading-relaxed text-ink-soft max-w-prose flex-1">
              {bio && bio.trim().length > 0
                ? `「${bio}」`
                : "「我还在找一句话,把自己写下来。」"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setDraftBio(bio);
                setEditingBio(true);
              }}
              className="shrink-0 rounded-sm border border-ink/20 bg-paper px-3 py-1.5 text-xs text-ink-soft hover:bg-paper-2 hover:text-ink"
            >
              {bio ? "改一句" : "写一句"}
            </button>
          </div>
        ) : (
          <div className="mt-3 flex items-start gap-2">
            <textarea
              value={draftBio}
              onChange={(e) => setDraftBio(e.target.value.slice(0, 80))}
              maxLength={80}
              rows={2}
              placeholder="用一句话写下「你此刻相信什么」。"
              className="flex-1 resize-none rounded-sm border-2 border-ink/25 bg-paper px-3 py-2 font-serif text-base italic text-ink-soft focus:border-vermilion focus:outline-none"
              style={{ caretColor: "#B14A3B" }}
              autoFocus
            />
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setBio(draftBio.trim());
                  setEditingBio(false);
                }}
                className="rounded-sm bg-vermilion px-3 py-1.5 text-xs text-paper hover:bg-vermilion/90"
              >
                保存
              </button>
              <button
                type="button"
                onClick={() => setEditingBio(false)}
                className="rounded-sm border border-ink/20 bg-paper px-3 py-1.5 text-xs text-ink-soft hover:bg-paper-2"
              >
                取消
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 看板 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-ink/10 border-b border-ink/10">
        <Stat
          icon={<MessageCircle className="h-3.5 w-3.5" />}
          label="问过次数"
          value={askedTotal}
        />
        <Stat
          icon={<Bookmark className="h-3.5 w-3.5" />}
          label="收藏哲人"
          value={bookmarks.length}
        />
        <Stat
          icon={<Quote className="h-3.5 w-3.5" />}
          label="收藏语录"
          value={quotes.length}
        />
        <Stat
          icon={<Edit3 className="h-3.5 w-3.5" />}
          label="写过笔记"
          value={0 /* me 页下方有,这里先占位 */}
        />
      </div>

      {/* 哲人时间线 */}
      <div className="px-5 py-5 sm:px-8 sm:py-6">
        <div className="mb-3 flex items-baseline justify-between">
          <div className="text-[10px] tracking-[0.4em] text-ink-mute">
            我对谈过的
          </div>
          <div className="text-[10px] tracking-[0.3em] text-ink-mute">
            {chattedPhilosophers.length} / {all.length} 位
          </div>
        </div>
        {!loaded && (
          <p className="text-xs text-ink-mute">读取本地数据…</p>
        )}
        {loaded && chattedPhilosophers.length === 0 && (
          <p className="text-sm text-ink-soft">
            还没拜访过任何哲人。从
            <Link
              href="/chat/zhuangzi"
              className="ml-1 text-vermilion underline"
            >
              与庄子对谈
            </Link>
            开始。
          </p>
        )}
        {loaded && chattedPhilosophers.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {chattedPhilosophers.map((p) => {
              const count = asked[p.id] ?? 0;
              return (
                <li key={p.id}>
                  <Link
                    href={`/chat/${p.id}`}
                    className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-paper px-2 py-1 text-xs hover:bg-paper-2 hover:border-vermilion/40 transition-colors"
                    title={`与${p.name}对谈过 ${count} 次`}
                  >
                    <PhilosopherAvatar p={p} size="xs" />
                    <span className="text-ink">{p.name}</span>
                    {count > 1 && (
                      <span className="text-[10px] text-vermilion">
                        ×{count}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex flex-col items-start px-4 py-3 sm:py-4">
      <div className="flex items-center gap-1.5 text-ink-mute">
        {icon}
        <span className="text-[10px] tracking-[0.3em]">{label}</span>
      </div>
      <div className="mt-1 text-brush text-2xl text-ink">{value}</div>
    </div>
  );
}
