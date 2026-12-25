import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getAllPhilosophers,
  getPhilosopherById,
} from "@/lib/philosophy";
import ChatBox from "@/components/ChatBox";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import MyNotePreview from "@/components/MyNotePreview";

export async function generateStaticParams() {
  return getAllPhilosophers().map((p) => ({ id: p.id }));
}

export function generateMetadata({ params }: { params: { id: string } }) {
  const p = getPhilosopherById(params.id);
  if (!p) return { title: "未找到 · 哲学小屋" };
  return { title: `与${p.name}问对 · 哲学小屋` };
}

export default function ChatPage({ params }: { params: { id: string } }) {
  const p = getPhilosopherById(params.id);
  if (!p) notFound();

  return (
    <section className="phone-chat-page">
      {/* 顶部题头:圆头像 + 标题 */}
      <header className="chat-context flex items-center gap-3">
        <PhilosopherAvatar p={p} size="sm" />
        <div className="flex-1 min-w-0">
          <div className="hidden">
            问对 · 二章
          </div>
          <h1 className="chat-page-title text-brush text-xl text-ink">
            与<span className="text-vermilion">{p.name}</span>对谈
          </h1>
          <p className="hidden sm:block mt-1 text-sm italic text-ink-soft truncate">
            「{p.tagline}」
          </p>
        </div>
        <div className="chat-context-actions flex shrink-0 items-center gap-1">
          <Link
            href={`/council/session/?ids=${p.id},${p.id==="zhuangzi"?"socrates":"zhuangzi"}`}
            className="rounded-sm border border-ink/15 px-3 py-2 text-sm text-ink hover:bg-paper"
          >
            同台 ↗
          </Link>
          <Link
            href={`/philosophers/${p.id}`}
            className="rounded-sm border border-ink/15 px-3 py-2 text-sm text-ink hover:bg-paper"
          >
            了解 {p.name} →
          </Link>
        </div>
      </header>

      {/* 主体:左立轴 + 右卷面 */}
      <div className="phone-chat-grid grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="phone-chat-side scroll-edge rounded-2xl border border-ink/15 bg-paper-2/80 p-5 lg:sticky lg:top-24 h-fit">
          <div className="text-[10px] tracking-[0.4em] text-ink-mute">小立轴</div>

          {/* 哲人简要 :与首页列表同样的头像+名字风格 */}
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-ink/10 bg-paper p-3">
            <PhilosopherAvatar p={p} size="sm" />
            <div className="min-w-0">
              <div className="text-brush text-base text-ink truncate">
                {p.name}
              </div>
              <div className="text-[10px] tracking-[0.3em] text-ink-mute truncate">
                {p.era} · {p.school}
              </div>
            </div>
          </div>

          <p className="mt-3 font-serif text-sm leading-relaxed text-ink-soft">
            {p.shortBio}
          </p>
          <MyNotePreview id={p.id} name={p.name} />
          <div className="mt-4">
            <div className="text-[10px] tracking-[0.3em] text-ink-mute">
              核心命题
            </div>
            <ul className="mt-2 space-y-1 text-sm text-ink-soft">
              {p.coreIdeas.slice(0, 4).map((c) => (
                <li key={c} className="flex gap-1">
                  <span aria-hidden className="text-vermilion">·</span>
                  <span>{c}</span>
                  </li>
                ))}
            </ul>
          </div>
          <div className="mt-5">
            <div className="text-[10px] tracking-[0.3em] text-ink-mute">
              转语别家
            </div>
            <ul className="mt-3 space-y-2">
              {getAllPhilosophers()
                .filter((q) => q.id !== p.id)
                .map((q) => (
                  <li key={q.id}>
                    <Link
                      href={`/chat/${q.id}`}
                      className="group flex items-center gap-3 rounded-lg border border-ink/10 bg-paper px-3 py-2 hover:bg-paper-2 transition-colors"
                    >
                      <PhilosopherAvatar p={q} size="xs" />
                      <div className="min-w-0 flex-1">
                        <div className="text-sm text-ink truncate group-hover:text-vermilion">
                          {q.name}
                        </div>
                        <div className="text-[10px] tracking-[0.3em] text-ink-mute truncate">
                          {q.era}
                        </div>
                      </div>
                      <span className="text-[10px] text-ink-mute group-hover:text-vermilion">
                        →
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </aside>

        <div className="phone-chat-frame">
          <ChatBox philosopher={p} mode="philosopher" />
        </div>
      </div>
    </section>
  );
}
