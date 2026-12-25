/**
 * 哲学小屋 logo — 「圆窗·问」印章
 * 米黄底 + 黑描边圆窗 + 黑十字窗格,右下角小朱砂「问」字
 * - `size`: 像素边长(默认 40)
 * - `text`: 是否在 logo 旁显示 "哲学小屋 / CABIN" 文字(用于 Navbar)
 */
export default function Logo({
  size = 40,
  showText = false,
}: {
  size?: number;
  showText?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 60 60"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="哲学小屋"
      >
        {/* 米黄圆窗底 */}
        <circle cx="30" cy="30" r="28" fill="#EFE8D5" />
        {/* 外黑描边 */}
        <circle cx="30" cy="30" r="28" fill="none" stroke="#1C1A17" strokeWidth="2" />
        {/* 内细圆线 */}
        <circle cx="30" cy="30" r="24" fill="none" stroke="#1C1A17" strokeWidth="0.5" opacity="0.5" />
        {/* 十字窗格:横 */}
        <line x1="6" y1="30" x2="54" y2="30" stroke="#1C1A17" strokeWidth="1.4" />
        {/* 十字窗格:竖 */}
        <line x1="30" y1="6" x2="30" y2="54" stroke="#1C1A17" strokeWidth="1.4" />
        {/* 中央黑点(窗心)— 仅在大尺寸时显示 */}
        {size >= 32 && (
          <circle cx="30" cy="30" r="1.4" fill="#1C1A17" />
        )}
        {/* 右下角朱砂「问」字 */}
        <text
          x="44"
          y="48"
          textAnchor="middle"
          fontSize={size >= 32 ? 12 : 9}
          fill="#A02E22"
          fontWeight="700"
          fontFamily="'Songti SC', 'Noto Serif SC', serif"
        >
          问
        </text>
      </svg>
      {showText && (
        <span className="hidden sm:flex flex-col leading-tight">
          <span className="text-brush text-xl text-ink">哲学小屋</span>
          <span className="text-[10px] tracking-[0.4em] text-ink-mute">CABIN</span>
        </span>
      )}
    </span>
  );
}
