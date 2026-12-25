import type { Philosopher } from "@/data/philosophers";
import { portraits, type RobeStyle, type Symbol, type PortraitScene } from "@/data/portraits";

/**
 * 2.5D 头像生成器 —— 共享同一支古典油画笔,
 * 由场景(底)+ 斗篷(身)+ 符号(符)三层叠加,每层用 SVG <g> 表达。
 */

type Props = {
  p: Philosopher;
  size?: number;
  className?: string;
};

// 把 hex 色提亮/压暗
function shade(hex: string, ratio: number): string {
  const m = hex.replace("#", "");
  const r = parseInt(m.substring(0, 2), 16);
  const g = parseInt(m.substring(2, 4), 16);
  const b = parseInt(m.substring(4, 6), 16);
  const f = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v + (ratio > 0 ? (255 - v) * ratio : v * ratio))));
  return `rgb(${f(r)}, ${f(g)}, ${f(b)})`;
}

// 圆周遮罩 (把方形 SVG 裁成圆形)
function circularClip(id: string) {
  return (
    <defs>
      <clipPath id={id}>
        <circle cx="60" cy="60" r="58" />
      </clipPath>
    </defs>
  );
}

// ===== 背景层 =====

function SceneBg({ scene, color, accent, idPrefix }: { scene: PortraitScene; color: string; accent: string; idPrefix: string }) {
  const id = `bg-grad-${idPrefix}-${scene}`;
  switch (scene) {
    case "cave":
      // 洞穴光束:深背景 + 一束斜光
      return (
        <>
          <defs>
            <radialGradient id={id} cx="30%" cy="20%" r="80%">
              <stop offset="0%" stopColor={shade(accent, 0.6)} />
              <stop offset="60%" stopColor={shade(color, -0.4)} />
              <stop offset="100%" stopColor="#1a1410" />
            </radialGradient>
            <linearGradient id={id + "b"} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f8e6a0" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#f8e6a0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 光束 */}
          <polygon points="20,0 60,0 90,120 30,120" fill={`url(#${id + "b"})`} opacity="0.7" />
          {/* 远处的锁链 */}
          <line x1="40" y1="20" x2="40" y2="105" stroke="#000" strokeWidth="0.8" opacity="0.5" />
          <line x1="55" y1="20" x2="55" y2="105" stroke="#000" strokeWidth="0.8" opacity="0.4" />
          <line x1="70" y1="20" x2="70" y2="105" stroke="#000" strokeWidth="0.8" opacity="0.3" />
        </>
      );
    case "sea":
      // 地中海:浅天 + 海平线
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(accent, 0.5)} />
              <stop offset="55%" stopColor={shade(color, -0.1)} />
              <stop offset="100%" stopColor={shade(color, -0.5)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 太阳 */}
          <circle cx="88" cy="32" r="9" fill="#F2D698" opacity="0.85" />
          {/* 海平线 */}
          <path d="M0 78 L120 78" stroke={shade(accent, -0.4)} strokeWidth="0.6" opacity="0.6" />
          {/* 海浪线 */}
          <path d="M0 88 Q20 85 40 88 T80 88 T120 88" fill="none" stroke="#fff" strokeWidth="0.6" opacity="0.4" />
          <path d="M0 96 Q20 93 40 96 T80 96 T120 96" fill="none" stroke="#fff" strokeWidth="0.5" opacity="0.3" />
        </>
      );
    case "mountain":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.4)} />
              <stop offset="100%" stopColor={shade(color, -0.4)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 远山 */}
          <path d="M0 90 L20 70 L40 85 L60 55 L80 80 L100 60 L120 88 L120 120 L0 120 Z" fill={shade(accent, -0.3)} opacity="0.85" />
          {/* 飞鸟 */}
          <path d="M85 35 q3 -3 6 0 q3 -3 6 0" fill="none" stroke="#1a1410" strokeWidth="0.6" />
          <path d="M95 45 q2 -2 4 0 q2 -2 4 0" fill="none" stroke="#1a1410" strokeWidth="0.5" />
        </>
      );
    case "forest":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.2)} />
              <stop offset="100%" stopColor={shade(color, -0.7)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 树影 */}
          <path d="M5 120 L5 50 L15 50 L20 40 L25 50 L35 50 L35 120 Z" fill={shade(accent, -0.4)} opacity="0.6" />
          <path d="M85 120 L85 40 L95 40 L100 30 L105 40 L115 40 L115 120 Z" fill={shade(accent, -0.5)} opacity="0.55" />
          <path d="M40 120 L40 70 L50 70 L55 60 L60 70 L70 70 L70 120 Z" fill={shade(accent, -0.4)} opacity="0.4" />
        </>
      );
    case "bamboo":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.3)} />
              <stop offset="100%" stopColor={shade(color, -0.3)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 竹枝 */}
          <line x1="15" y1="0" x2="15" y2="120" stroke={shade(accent, -0.2)} strokeWidth="2" />
          <line x1="18" y1="30" x2="35" y2="22" stroke={shade(accent, -0.2)} strokeWidth="1.2" />
          <line x1="18" y1="55" x2="40" y2="50" stroke={shade(accent, -0.2)} strokeWidth="1.2" />
          <line x1="100" y1="0" x2="100" y2="120" stroke={shade(accent, -0.3)} strokeWidth="2.5" />
          <line x1="98" y1="40" x2="80" y2="35" stroke={shade(accent, -0.3)} strokeWidth="1.4" />
          <line x1="98" y1="70" x2="78" y2="65" stroke={shade(accent, -0.3)} strokeWidth="1.4" />
          {/* 竹叶 */}
          <path d="M35 22 q5 -3 10 -8" fill="none" stroke={shade(color, -0.5)} strokeWidth="1.2" />
          <path d="M40 50 q6 -2 12 -7" fill="none" stroke={shade(color, -0.5)} strokeWidth="1.2" />
        </>
      );
    case "starry":
      return (
        <>
          <defs>
            <radialGradient id={id} cx="50%" cy="40%" r="80%">
              <stop offset="0%" stopColor={shade(color, 0.2)} />
              <stop offset="100%" stopColor="#0a0814" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 星辰 */}
          {[[20, 20], [40, 12], [60, 25], [85, 18], [100, 35], [25, 40], [95, 50], [70, 60], [105, 65], [15, 60], [50, 50], [80, 70]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.2 : 0.7} fill="#fff" opacity={0.6 + (i % 3) * 0.15} />
          ))}
          {/* 流星 */}
          <line x1="90" y1="10" x2="105" y2="20" stroke="#fff" strokeWidth="0.5" opacity="0.7" />
        </>
      );
    case "temple":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.4)} />
              <stop offset="100%" stopColor={shade(color, -0.5)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 廊柱 */}
          <rect x="10" y="40" width="6" height="60" fill={shade(accent, -0.3)} opacity="0.6" />
          <rect x="30" y="40" width="6" height="60" fill={shade(accent, -0.3)} opacity="0.5" />
          <rect x="84" y="40" width="6" height="60" fill={shade(accent, -0.3)} opacity="0.5" />
          <rect x="104" y="40" width="6" height="60" fill={shade(accent, -0.3)} opacity="0.6" />
          <rect x="0" y="36" width="120" height="4" fill={shade(accent, -0.4)} />
        </>
      );
    case "library":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.2)} />
              <stop offset="100%" stopColor={shade(color, -0.6)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 书脊 */}
          {Array.from({ length: 12 }).map((_, i) => {
            const x = 4 + i * 9.5;
            const h = 50 + (i % 3) * 8;
            const c = [shade(color, -0.2), shade(accent, -0.2), "#5a3a1a", "#8b6f47"][i % 4];
            return (
              <rect key={i} x={x} y={120 - h - 10} width="7" height={h} fill={c} opacity="0.85" />
            );
          })}
          {/* 书架横板 */}
          <rect x="0" y="110" width="120" height="2" fill={shade(accent, -0.5)} />
          <rect x="0" y="60" width="120" height="2" fill={shade(accent, -0.5)} opacity="0.5" />
        </>
      );
    case "archive":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.1)} />
              <stop offset="100%" stopColor="#0a0a0a" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 档案盒栅格 */}
          {Array.from({ length: 5 }).map((_, row) =>
            Array.from({ length: 6 }).map((_, col) => (
              <rect
                key={`${row}-${col}`}
                x={5 + col * 19}
                y={10 + row * 22}
                width="16"
                height="18"
                fill="#3a2a1a"
                stroke="#1a1410"
                strokeWidth="0.4"
                opacity="0.7"
              />
            ))
          )}
        </>
      );
    case "chalkboard":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2a3530" />
              <stop offset="100%" stopColor="#1a2420" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 粉笔痕迹 */}
          <path d="M10 25 Q30 22 50 28 T90 25" fill="none" stroke="#e8e4d8" strokeWidth="0.7" opacity="0.4" />
          <text x="14" y="55" fontSize="9" fill="#e8e4d8" opacity="0.55" fontFamily="serif">∀x</text>
          <text x="42" y="65" fontSize="8" fill="#e8e4d8" opacity="0.5" fontFamily="serif">différance</text>
          <line x1="10" y1="80" x2="100" y2="78" stroke="#e8e4d8" strokeWidth="0.5" opacity="0.4" />
          <text x="14" y="100" fontSize="7" fill="#e8e4d8" opacity="0.4" fontFamily="serif">⊥ ≠ ⟂</text>
        </>
      );
    case "flame":
      return (
        <>
          <defs>
            <radialGradient id={id} cx="50%" cy="60%" r="70%">
              <stop offset="0%" stopColor={shade(color, 0.5)} />
              <stop offset="60%" stopColor={shade(color, -0.3)} />
              <stop offset="100%" stopColor="#0a0612" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 烛火 */}
          <ellipse cx="60" cy="50" rx="5" ry="9" fill="#FFD27A" opacity="0.85" />
          <ellipse cx="60" cy="48" rx="2.5" ry="5" fill="#FFF6D0" opacity="0.95" />
          <rect x="58.5" y="56" width="3" height="6" fill="#8b6f47" />
          <ellipse cx="60" cy="62" rx="6" ry="2" fill="#FFD27A" opacity="0.5" />
        </>
      );
    case "pilgrim":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.3)} />
              <stop offset="100%" stopColor={shade(color, -0.5)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 菩提叶 */}
          <path d="M20 30 q5 -10 15 -8 q-3 8 -15 8 Z" fill={shade(color, -0.3)} opacity="0.6" />
          <path d="M85 25 q8 -8 18 -5 q-5 8 -18 5 Z" fill={shade(color, -0.3)} opacity="0.55" />
          <path d="M30 95 q5 -8 13 -6 q-3 8 -13 6 Z" fill={shade(color, -0.3)} opacity="0.5" />
          <path d="M85 90 q8 -6 17 -3 q-5 7 -17 3 Z" fill={shade(color, -0.3)} opacity="0.55" />
          {/* 远山 */}
          <path d="M0 110 L30 90 L60 105 L90 88 L120 110 L120 120 L0 120 Z" fill={shade(accent, -0.4)} opacity="0.7" />
        </>
      );
    case "factory":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.1)} />
              <stop offset="100%" stopColor={shade(color, -0.6)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 烟囱 */}
          <rect x="22" y="50" width="8" height="55" fill={shade(accent, -0.5)} opacity="0.85" />
          <rect x="40" y="65" width="6" height="40" fill={shade(accent, -0.5)} opacity="0.75" />
          {/* 烟 */}
          <ellipse cx="26" cy="48" rx="10" ry="6" fill={shade(color, 0.2)} opacity="0.4" />
          <ellipse cx="28" cy="38" rx="13" ry="7" fill={shade(color, 0.2)} opacity="0.3" />
          <ellipse cx="22" cy="28" rx="14" ry="6" fill={shade(color, 0.2)} opacity="0.2" />
          {/* 齿轮轮廓 */}
          <circle cx="85" cy="50" r="14" fill="none" stroke={shade(accent, -0.3)} strokeWidth="0.8" opacity="0.6" />
          <circle cx="85" cy="50" r="6" fill="none" stroke={shade(accent, -0.3)} strokeWidth="0.6" opacity="0.6" />
        </>
      );
    case "cafe":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.3)} />
              <stop offset="100%" stopColor={shade(color, -0.4)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 雨丝 */}
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={i} x1={10 + i * 14} y1={5} x2={5 + i * 14} y2={20} stroke={shade(accent, -0.3)} strokeWidth="0.4" opacity="0.4" />
          ))}
          {/* 咖啡杯 */}
          <ellipse cx="92" cy="92" rx="10" ry="3" fill={shade(accent, -0.3)} opacity="0.8" />
          <path d="M82 92 L86 105 L98 105 L102 92" fill={shade(color, -0.3)} opacity="0.7" />
          <ellipse cx="92" cy="92" rx="9" ry="2.5" fill={shade(accent, 0.3)} opacity="0.6" />
          {/* 蒸汽 */}
          <path d="M90 88 q2 -4 0 -8 q-2 -4 0 -8" fill="none" stroke="#fff" strokeWidth="0.5" opacity="0.5" />
        </>
      );
    case "lonely":
      return (
        <>
          <defs>
            <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={shade(color, 0.2)} />
              <stop offset="100%" stopColor={shade(color, -0.6)} />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill={`url(#${id})`} />
          {/* 远景剪影小径 */}
          <path d="M60 0 L48 120 L72 120 Z" fill={shade(accent, -0.4)} opacity="0.5" />
          {/* 单飞鸟 */}
          <path d="M75 22 q4 -3 8 0 q4 -3 8 0" fill="none" stroke="#1a1410" strokeWidth="0.7" />
          <path d="M30 35 q3 -2 6 0 q3 -2 6 0" fill="none" stroke="#1a1410" strokeWidth="0.5" opacity="0.7" />
        </>
      );
  }
}

// ===== 斗篷层 =====

function Robe({
  robe,
  color,
  accent,
  pose,
  mood,
}: {
  robe: RobeStyle;
  color: string;
  accent: string;
  pose: "front" | "left" | "right";
  mood?: "calm" | "stern" | "wise" | "soft" | "fierce";
}) {
  const headY = 48;
  const headR = 9;
  const cx = pose === "left" ? 56 : pose === "right" ? 64 : 60;
  // 头部颜色根据 mood 略有不同
  const skin = mood === "stern" ? "#d4b696" : mood === "fierce" ? "#c89878" : mood === "wise" ? "#d8b89c" : mood === "soft" ? "#e6c8a8" : "#d4b696";

  const base = (
    <>
      {/* 头部 */}
      <circle cx={cx} cy={headY} r={headR} fill={skin} />
      {/* 脖子 */}
      <rect x={cx - 3} y={headY + headR - 2} width="6" height="5" fill={skin} />
    </>
  );

  switch (robe) {
    case "toga":
      return (
        <>
          {base}
          {/* 长袍 */}
          <path d={`M${cx - 22} 110 L${cx - 18} 56 Q${cx - 10} 52 ${cx} 54 Q${cx + 10} 52 ${cx + 18} 56 L${cx + 22} 110 Z`} fill={shade(color, -0.15)} />
          {/* 长袍褶皱 */}
          <path d={`M${cx - 12} 60 L${cx - 8} 105`} stroke={shade(accent, -0.3)} strokeWidth="0.6" opacity="0.6" fill="none" />
          <path d={`M${cx + 12} 60 L${cx + 8} 105`} stroke={shade(accent, -0.3)} strokeWidth="0.6" opacity="0.6" fill="none" />
          <path d={`M${cx - 4} 56 L${cx - 4} 108`} stroke={shade(accent, -0.3)} strokeWidth="0.4" opacity="0.5" fill="none" />
          {/* 头发(短卷) */}
          <path d={`M${cx - 9} ${headY - 4} q${-2} -8 9 -8 q11 0 9 8 q${-3} -3 -9 -3 q${-6} 0 -9 3 Z`} fill="#3a2a1a" opacity="0.85" />
        </>
      );
    case "hanfu":
      return (
        <>
          {base}
          {/* 宽袖汉服 */}
          <path d={`M${cx - 24} 110 L${cx - 20} 62 L${cx - 8} 56 L${cx + 8} 56 L${cx + 20} 62 L${cx + 24} 110 Z`} fill={shade(color, -0.15)} />
          {/* 衣襟 V 字 */}
          <path d={`M${cx - 4} 56 L${cx} 70 L${cx + 4} 56`} fill={shade(color, -0.35)} />
          {/* 腰带 */}
          <rect x={cx - 14} y="78" width="28" height="3" fill={shade(accent, 0.1)} />
          {/* 头发(束髻) */}
          <ellipse cx={cx} cy={headY - 3} rx="9" ry="5" fill="#1a1410" />
          <rect x={cx - 2} y={headY - 13} width="4" height="6" fill="#1a1410" />
        </>
      );
    case "robe":
      return (
        <>
          {base}
          {/* 僧袍 */}
          <path d={`M${cx - 22} 110 L${cx - 18} 56 Q${cx - 6} 52 ${cx} 52 Q${cx + 6} 52 ${cx + 18} 56 L${cx + 22} 110 Z`} fill={shade(color, -0.1)} />
          {/* 袒右肩(露右肩) */}
          <path d={`M${cx + 4} 56 L${cx + 14} 60 L${cx + 8} 90 L${cx + 4} 90 Z`} fill={shade(skin, 0.05)} />
          {/* 头部光环 */}
          <ellipse cx={cx} cy={headY - 4} rx="13" ry="6" fill="none" stroke={shade(accent, 0.3)} strokeWidth="0.8" opacity="0.55" />
          {/* 短寸头 */}
          <path d={`M${cx - 8} ${headY - 4} q${-2} -7 8 -7 q10 0 8 7 Z`} fill="#1a1410" opacity="0.85" />
        </>
      );
    case "scholar":
      return (
        <>
          {base}
          {/* 儒士深衣 */}
          <path d={`M${cx - 22} 110 L${cx - 18} 58 L${cx - 4} 54 L${cx + 4} 54 L${cx + 18} 58 L${cx + 22} 110 Z`} fill={shade(color, -0.25)} />
          {/* 宽袖 */}
          <path d={`M${cx - 22} 110 L${cx - 26} 70 L${cx - 16} 58 Z`} fill={shade(color, -0.35)} />
          <path d={`M${cx + 22} 110 L${cx + 26} 70 L${cx + 16} 58 Z`} fill={shade(color, -0.35)} />
          {/* 衣领 */}
          <path d={`M${cx - 4} 54 L${cx} 64 L${cx + 4} 54`} fill={shade(color, -0.4)} />
          {/* 发髻 + 头巾 */}
          <ellipse cx={cx} cy={headY - 4} rx="9" ry="5" fill="#1a1410" />
          <rect x={cx - 8} y={headY - 10} width="16" height="4" fill={shade(accent, -0.5)} />
        </>
      );
    case "coat":
      return (
        <>
          {base}
          {/* 19 世纪大衣 */}
          <path d={`M${cx - 22} 110 L${cx - 18} 60 L${cx - 8} 54 L${cx} 56 L${cx + 8} 54 L${cx + 18} 60 L${cx + 22} 110 Z`} fill={shade(color, -0.2)} />
          {/* 翻领 */}
          <path d={`M${cx - 4} 54 L${cx} 70 L${cx + 4} 54 Z`} fill={shade(color, -0.45)} />
          {/* 衣扣 */}
          <circle cx={cx} cy="78" r="1" fill={shade(accent, -0.3)} />
          <circle cx={cx} cy="92" r="1" fill={shade(accent, -0.3)} />
          {/* 蓬乱头发 */}
          <path d={`M${cx - 9} ${headY - 4} q${-3} -10 9 -10 q12 0 9 10 q${-2} -4 -9 -4 q${-7} 0 -9 4 Z`} fill={shade(accent, -0.5)} />
          {/* 大胡子 (康德 / 马克思 / 尼采) */}
          {mood === "fierce" && (
            <path d={`M${cx - 8} ${headY + 4} q${-2} 12 8 12 q10 0 8 -12 q${-3} 5 -8 5 q${-5} 0 -8 -5 Z`} fill={shade(accent, -0.6)} />
          )}
          {mood === "stern" && (
            <path d={`M${cx - 7} ${headY + 4} q${-1} 8 7 8 q8 0 7 -8 q${-2} 3 -7 3 q${-5} 0 -7 -3 Z`} fill={shade(accent, -0.55)} />
          )}
        </>
      );
    case "suit":
      return (
        <>
          {base}
          {/* 西装 */}
          <path d={`M${cx - 22} 110 L${cx - 18} 58 L${cx - 8} 54 L${cx} 58 L${cx + 8} 54 L${cx + 18} 58 L${cx + 22} 110 Z`} fill={shade(color, -0.3)} />
          {/* 白衬衫领 */}
          <path d={`M${cx - 4} 54 L${cx} 68 L${cx + 4} 54 Z`} fill="#f5f0e6" />
          {/* 领带 */}
          <path d={`M${cx - 2} 64 L${cx} 82 L${cx + 2} 64 Z`} fill={shade(accent, -0.4)} />
          {/* 整齐分头 */}
          <path d={`M${cx - 9} ${headY - 4} q${-2} -9 9 -9 q11 0 9 9 q${-3} -3 -9 -3 q${-6} 0 -9 3 Z`} fill={shade(accent, -0.4)} />
        </>
      );
    case "turtleneck":
      return (
        <>
          {base}
          {/* 高领毛衫 */}
          <path d={`M${cx - 22} 110 L${cx - 18} 60 L${cx - 10} 50 L${cx} 50 L${cx + 10} 50 L${cx + 18} 60 L${cx + 22} 110 Z`} fill={shade(color, -0.3)} />
          {/* 高领 */}
          <path d={`M${cx - 7} 50 Q${cx - 5} 60 ${cx} 60 Q${cx + 5} 60 ${cx + 7} 50 Z`} fill={shade(color, -0.45)} />
          {/* 乱发 */}
          <path d={`M${cx - 9} ${headY - 4} q${-2} -9 9 -9 q11 0 9 9 q${-3} -3 -9 -3 q${-6} 0 -9 3 Z`} fill="#1a1410" />
        </>
      );
  }
}

// ===== 符号层 =====

function SymbolOf({
  sym,
  color,
  accent,
  pose,
}: {
  sym: Symbol;
  color: string;
  accent: string;
  pose: "front" | "left" | "right";
}) {
  // 符号放在剪影前方;根据 pose 左右偏移
  const ox = pose === "left" ? -8 : pose === "right" ? 8 : 0;
  const baseProps = { stroke: shade(accent, -0.1), fill: shade(accent, 0.3), strokeWidth: 1 };
  switch (sym) {
    case "scroll":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <rect x="78" y="62" width="22" height="9" rx="4" fill={shade(accent, 0.4)} stroke={shade(accent, -0.3)} />
          <line x1="83" y1="65" x2="93" y2="65" stroke="#1a1410" strokeWidth="0.4" opacity="0.6" />
          <line x1="83" y1="68" x2="90" y2="68" stroke="#1a1410" strokeWidth="0.4" opacity="0.6" />
        </g>
      );
    case "scroll-light":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <rect x="78" y="62" width="22" height="9" rx="4" fill={shade(accent, 0.4)} stroke={shade(accent, -0.3)} />
          <circle cx="100" cy="55" r="5" fill="#FFE08A" opacity="0.85" />
        </g>
      );
    case "staff":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <line x1="100" y1="40" x2="100" y2="110" stroke="#3a2a1a" strokeWidth="1.6" />
          <circle cx="100" cy="38" r="3" fill={shade(accent, 0.4)} />
        </g>
      );
    case "fan":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <path d="M82 62 L102 60 L98 78 L86 76 Z" fill={shade(accent, 0.3)} stroke={shade(accent, -0.3)} strokeWidth="0.6" />
          <line x1="90" y1="60" x2="92" y2="80" stroke={shade(accent, -0.4)} strokeWidth="0.5" />
        </g>
      );
    case "compass":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <circle cx="92" cy="70" r="11" fill="none" stroke={shade(accent, 0.1)} strokeWidth="1.2" />
          <line x1="92" y1="60" x2="92" y2="80" stroke={shade(accent, 0.1)} strokeWidth="0.6" />
          <line x1="82" y1="70" x2="102" y2="70" stroke={shade(accent, 0.1)} strokeWidth="0.6" />
          <polygon points="92,62 88,72 92,68" fill={shade(accent, 0.3)} />
        </g>
      );
    case "lamp":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <rect x="92" y="76" width="10" height="6" fill={shade(accent, 0.1)} />
          <rect x="96" y="68" width="2" height="8" fill="#3a2a1a" />
          <ellipse cx="97" cy="65" rx="6" ry="4" fill="#FFD27A" opacity="0.9" />
          <ellipse cx="97" cy="65" rx="3" ry="2" fill="#FFF6D0" />
        </g>
      );
    case "book":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <rect x="80" y="74" width="22" height="16" fill={shade(accent, 0.3)} stroke={shade(accent, -0.4)} strokeWidth="0.6" />
          <rect x="80" y="74" width="22" height="3" fill={shade(accent, -0.2)} />
          <line x1="91" y1="74" x2="91" y2="90" stroke={shade(accent, -0.4)} strokeWidth="0.5" />
        </g>
      );
    case "pen":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <line x1="80" y1="80" x2="100" y2="60" stroke="#1a1410" strokeWidth="1.4" />
          <line x1="98" y1="58" x2="103" y2="63" stroke="#1a1410" strokeWidth="2" />
          <circle cx="81" cy="81" r="0.8" fill="#1a1410" opacity="0.6" />
        </g>
      );
    case "axe":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <rect x="88" y="48" width="2" height="55" fill="#5a3a1a" />
          <polygon points="86,55 95,52 96,68 86,65" fill={shade(accent, -0.1)} stroke={shade(accent, -0.4)} strokeWidth="0.6" />
        </g>
      );
    case "rope":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <line x1="82" y1="100" x2="92" y2="100" stroke="#3a2a1a" strokeWidth="1.4" />
          <line x1="92" y1="100" x2="100" y2="92" stroke="#3a2a1a" strokeWidth="1.4" />
          <line x1="100" y1="92" x2="106" y2="92" stroke="#3a2a1a" strokeWidth="1.4" />
        </g>
      );
    case "butterfly":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <ellipse cx="92" cy="62" rx="2" ry="6" fill={shade(accent, -0.2)} />
          <path d="M92 60 q-9 -6 -12 -2 q-2 6 6 8 Z" fill={shade(accent, 0.4)} stroke={shade(accent, -0.3)} strokeWidth="0.5" />
          <path d="M92 60 q9 -6 12 -2 q2 6 -6 8 Z" fill={shade(accent, 0.4)} stroke={shade(accent, -0.3)} strokeWidth="0.5" />
          <path d="M92 64 q-9 -2 -10 4 q0 5 7 4 Z" fill={shade(accent, 0.3)} stroke={shade(accent, -0.3)} strokeWidth="0.5" />
          <path d="M92 64 q9 -2 10 4 q0 5 -7 4 Z" fill={shade(accent, 0.3)} stroke={shade(accent, -0.3)} strokeWidth="0.5" />
        </g>
      );
    case "ox":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <ellipse cx="92" cy="100" rx="11" ry="3" fill={shade(accent, -0.4)} />
          <rect x="84" y="92" width="3" height="8" fill={shade(accent, -0.4)} />
          <rect x="97" y="92" width="3" height="8" fill={shade(accent, -0.4)} />
          <ellipse cx="92" cy="92" rx="7" ry="4" fill={shade(accent, -0.5)} />
          <line x1="86" y1="89" x2="82" y2="84" stroke={shade(accent, -0.4)} strokeWidth="0.8" />
          <line x1="98" y1="89" x2="102" y2="84" stroke={shade(accent, -0.4)} strokeWidth="0.8" />
        </g>
      );
    case "wheel":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <circle cx="92" cy="72" r="10" fill="none" stroke={shade(accent, 0.2)} strokeWidth="1.4" />
          <circle cx="92" cy="72" r="2.5" fill={shade(accent, 0.4)} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={92 + Math.cos((deg * Math.PI) / 180) * 2.5}
              y1={72 + Math.sin((deg * Math.PI) / 180) * 2.5}
              x2={92 + Math.cos((deg * Math.PI) / 180) * 10}
              y2={72 + Math.sin((deg * Math.PI) / 180) * 10}
              stroke={shade(accent, 0.2)}
              strokeWidth="0.8"
            />
          ))}
        </g>
      );
    case "binoculars":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <circle cx="86" cy="68" r="4" fill="none" stroke={shade(accent, -0.1)} strokeWidth="1.2" />
          <circle cx="98" cy="68" r="4" fill="none" stroke={shade(accent, -0.1)} strokeWidth="1.2" />
          <line x1="90" y1="68" x2="94" y2="68" stroke={shade(accent, -0.1)} strokeWidth="1.2" />
        </g>
      );
    case "magnifier":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <circle cx="88" cy="68" r="7" fill="none" stroke={shade(accent, -0.1)} strokeWidth="1.6" />
          <circle cx="88" cy="68" r="5" fill={shade(accent, 0.3)} opacity="0.4" />
          <line x1="93" y1="73" x2="100" y2="80" stroke={shade(accent, -0.1)} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "star":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <polygon
            points="92,58 94,68 104,68 96,74 99,84 92,78 85,84 88,74 80,68 90,68"
            fill={shade(accent, 0.5)}
            stroke={shade(accent, -0.2)}
            strokeWidth="0.5"
          />
        </g>
      );
    case "wall":
      return (
        <g transform={`translate(${ox}, 0)`}>
          {/* 洞穴内壁投影:几个几何形 */}
          <polygon points="78,70 88,60 95,72 86,80" fill="none" stroke={shade(accent, 0.3)} strokeWidth="0.8" opacity="0.8" />
          <line x1="78" y1="76" x2="100" y2="64" stroke={shade(accent, 0.3)} strokeWidth="0.6" opacity="0.6" />
        </g>
      );
    case "sun":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <circle cx="92" cy="62" r="6" fill="#FFE08A" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1={92 + Math.cos((deg * Math.PI) / 180) * 9}
              y1={62 + Math.sin((deg * Math.PI) / 180) * 9}
              x2={92 + Math.cos((deg * Math.PI) / 180) * 13}
              y2={62 + Math.sin((deg * Math.PI) / 180) * 13}
              stroke="#FFE08A"
              strokeWidth="1"
            />
          ))}
        </g>
      );
    case "clock":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <circle cx="92" cy="70" r="9" fill="none" stroke={shade(accent, 0.1)} strokeWidth="1.2" />
          <line x1="92" y1="70" x2="92" y2="64" stroke={shade(accent, 0.2)} strokeWidth="1.2" />
          <line x1="92" y1="70" x2="96" y2="72" stroke={shade(accent, 0.2)} strokeWidth="0.8" />
        </g>
      );
    case "wave":
      return (
        <g transform={`translate(${ox}, 0)`}>
          <path d="M76 78 Q82 74 88 78 T100 78" fill="none" stroke="#fff" strokeWidth="1" opacity="0.85" />
          <path d="M76 84 Q82 80 88 84 T100 84" fill="none" stroke="#fff" strokeWidth="0.8" opacity="0.7" />
          <path d="M76 90 Q82 86 88 90 T100 90" fill="none" stroke="#fff" strokeWidth="0.6" opacity="0.55" />
        </g>
      );
  }
}

// ===== 头像主体 =====

export default function PhilosopherPortrait({
  p,
  size = 96,
  className = "",
}: Props) {
  const cfg = portraits[p.id] || {
    scene: "library" as PortraitScene,
    robe: "toga" as RobeStyle,
    symbol: "scroll" as Symbol,
    pose: "front" as const,
    mood: "calm" as const,
  };
  const clipId = `clip-${p.id}`;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      className={`block ${className}`}
      role="img"
      aria-label={p.name}
    >
      {circularClip(clipId)}
      <g clipPath={`url(#${clipId})`}>
        {/* 底层:背景 */}
        <SceneBg scene={cfg.scene} color={p.color} accent={p.accent} idPrefix={p.id} />
        {/* 中层:剪影 + 斗篷 */}
        <Robe
          robe={cfg.robe}
          color={p.color}
          accent={p.accent}
          pose={cfg.pose ?? "front"}
          mood={cfg.mood ?? "calm"}
        />
        {/* 上层:符号 */}
        <SymbolOf sym={cfg.symbol} color={p.color} accent={p.accent} pose={cfg.pose ?? "front"} />
        {/* 暗角 */}
        <rect width="120" height="120" fill="url(#vignette)" opacity="0.0" />
        <defs>
          <radialGradient id="vignette" cx="50%" cy="50%" r="65%">
            <stop offset="60%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.35" />
          </radialGradient>
        </defs>
        <rect width="120" height="120" fill="url(#vignette)" />
      </g>
      {/* 圆环描边 */}
      <circle cx="60" cy="60" r="58" fill="none" stroke={p.accent} strokeWidth="1.2" opacity="0.55" />
      <circle cx="60" cy="60" r="56" fill="none" stroke="#fff" strokeWidth="0.5" opacity="0.2" />
    </svg>
  );
}
