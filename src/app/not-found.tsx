import Link from "next/link";

export default function NotFound() {
  return (
    <section className="pt-32 pb-20 text-center">
      <div className="text-5xl">🍂</div>
      <h1 className="mt-4 font-serif text-3xl text-ink">这扇门扉空着</h1>
      <p className="mt-2 text-sm text-ink-soft">你要找的人或页面,或许走出了这座小屋。</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-ink px-4 py-2 text-sm text-paper hover:bg-ink-soft">
        回到大厅
      </Link>
    </section>
  );
}
