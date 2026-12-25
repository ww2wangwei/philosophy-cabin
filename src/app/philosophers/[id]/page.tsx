import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MessageCircle, BookOpen } from "lucide-react";
import {
  getAllPhilosophers,
  getNextPhilosopher,
  getPhilosopherById,
  getPrevPhilosopher,
} from "@/lib/philosophy";
import ConceptCloud from "@/components/ConceptCloud";
import Timeline from "@/components/Timeline";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import PhilosopherActions from "@/components/PhilosopherActions";
import QuoteCard from "@/components/QuoteCard";
import KindBadge from "@/components/KindBadge";

export async function generateStaticParams() {
  return getAllPhilosophers().map((p) => ({ id: p.id }));
}

export function generateMetadata({ params }: { params: { id: string } }) {
  const p = getPhilosopherById(params.id);
  if (!p) return { title: "未找到 · 哲学小屋" };
  return {
    title: `${p.name} (${p.nameEn}) · 哲学小屋`,
    description: p.shortBio,
  };
}

export default function PhilosopherDetail({
  params,
}: {
  params: { id: string };
}) {
  const p = getPhilosopherById(params.id);
  if (!p) notFound();
  const prev = getPrevPhilosopher(p.id);
  const next = getNextPhilosopher(p.id);

  return (
    <article className="philosopher-detail">
      {/* 头部:超大头像 + 立轴文字 */}
      <header className="detail-hero">
        <div className="detail-masthead"><div className="portrait-frame"><PhilosopherAvatar p={p} size="2xl" shape="portrait" className="detail-painting" showKindDot={false}/><span>艺术肖像</span></div>
         <div className="detail-metadata"><KindBadge p={p}/><h1>{p.name}</h1><p className="detail-en">{p.nameEn}</p><p className="detail-years">{p.era}</p><p className="detail-school">{p.school}</p></div>
        </div>
        <blockquote className="detail-thought">「{p.tagline}」</blockquote>
        <div className="detail-buttons"><Link href={`/chat/${p.id}/`} className="primary-action"><MessageCircle size={18}/> 开始对话</Link><a href="#concepts" className="secondary-action"><BookOpen size={18}/> 阅读精华</a></div>
        <div className="detail-collect"><PhilosopherActions p={p} layout="row"/></div>
      </header>

      {/* 主体两栏 */}
      <section className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="text-brush text-2xl text-ink">小传</h2>
          <p className="mt-3 font-serif leading-loose text-ink-soft max-w-prose">
            {p.bio}
          </p>

          <h3 className="mt-10 text-brush text-xl text-ink">生平节点</h3>
          <div className="mt-3">
            <Timeline items={p.timeline} />
          </div>

          <h3
            id="concepts"
            className="mt-10 text-brush text-2xl text-ink scroll-mt-24"
          >
            核心命题
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {p.coreIdeas.map((c) => (
              <li
                key={c}
                className="rounded-sm border border-ink/20 bg-paper-2 px-3 py-1 text-sm text-ink"
              >
                {c}
              </li>
            ))}
          </ul>

          <h3 className="mt-10 text-brush text-2xl text-ink">概念词典</h3>
          <p className="mt-2 text-sm text-ink-soft">
            这些不是术语表,而是他/她用来
            <span className="text-vermilion">看世界</span>
            的几把钥匙。
          </p>
          <div className="mt-4">
            <ConceptCloud concepts={p.concepts} />
          </div>
        </div>

        {/* 侧栏:立轴 */}
        <aside className="lg:sticky lg:top-24 h-fit">
          <div className="rounded-2xl border-2 border-ink/15 bg-paper-2/80 p-6 shadow-vintage scroll-edge">
            <div className="text-[10px] tracking-[0.4em] text-ink-mute">
              小屋主人 · 抄录
            </div>
            <h3 className="mt-2 text-brush text-lg text-ink">他/她最常说</h3>
            <ul className="mt-3 space-y-2">
              {p.quotes.map((q, i) => (
                <li key={i}>
                  <QuoteCard
                    philosopherId={p.id}
                    quoteIndex={i}
                    text={q}
                  />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10px] tracking-[0.3em] text-ink-mute">
              点击爱心即可收藏 · 在「我的」中查看
            </p>

            <div className="mt-6">
              <h4 className="text-brush text-sm text-ink-mute">主要著作</h4>
              <ul className="mt-2 space-y-1 text-sm text-ink-soft">
                {p.literature.map((l) => (
                  <li key={l} className="flex gap-1">
                    <span aria-hidden className="text-vermilion">·</span>
                    <span>{l}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <Link
                href={`/chat/${p.id}`}
                className="rounded-sm bg-lacquer px-3 py-2 text-center text-xs text-paper hover:bg-lacquer/85"
              >
                与他对话 →
              </Link>
              <Link
                href="/life"
                className="rounded-sm border border-ink/15 px-3 py-2 text-center text-xs text-ink hover:bg-paper"
              >
                拿他去解难题
              </Link>
            </div>
          </div>
        </aside>
      </section>

      {/* 其他哲人圆头像列表(与列表页风格一致) */}
      <section className="mt-14 border-t border-ink/15 pt-8">
        <div className="text-[10px] tracking-[0.5em] text-ink-mute">
          其他几位
        </div>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {getAllPhilosophers()
            .filter((q) => q.id !== p.id)
            .map((q) => (
              <li key={q.id}>
                <Link
                  href={`/philosophers/${q.id}`}
                  className="flex items-center gap-3 rounded-xl border border-ink/10 bg-paper-warm px-3 py-3 hover:bg-paper-2 transition-colors"
                >
                  <PhilosopherAvatar p={q} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-brush text-base text-ink truncate">
                      {q.name}
                    </div>
                    <div className="text-[10px] tracking-[0.3em] text-ink-mute truncate">
                      {q.era} · {q.school}
                    </div>
                  </div>
                  <span className="text-xs text-vermilion">→</span>
                </Link>
              </li>
            ))}
        </ul>
      </section>

      {/* 上下位 */}
      <nav className="mt-10 flex items-center justify-between border-t border-ink/15 pt-6 text-sm text-ink-soft">
        {prev ? (
          <Link
            href={`/philosophers/${prev.id}`}
            className="group inline-flex items-center gap-2 hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
            <span>
              <span className="block text-[10px] tracking-[0.4em] text-ink-mute">
                上一位
              </span>
              {prev.name}
            </span>
          </Link>
        ) : (
          <span />
        )}
        <Link href="/philosophers" className="text-ink-mute hover:text-ink">
          · 回到五室 ·
        </Link>
        {next ? (
          <Link
            href={`/philosophers/${next.id}`}
            className="group inline-flex items-center gap-2 hover:text-ink"
          >
            <span className="text-right">
              <span className="block text-[10px] tracking-[0.4em] text-ink-mute">
                下一位
              </span>
              {next.name}
            </span>
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
