/**
 * 分享卡 SVG 模板 —— 800×1200 竖版(2:3,适配小红书/朋友圈/微博)。
 * 不依赖 React:从数据直接渲染为 SVG 字符串。
 * 渲染由 /api/share-card 服务端调用,栅格化成 PNG 返回。
 */

import {
  getAllPhilosophers,
  getPhilosopherById,
} from "@/lib/philosophy";
import type { Philosopher } from "@/data/philosophers";
// qr-image:纯 JS 同步生成 QR 矩阵,服务端 + 浏览器都能跑。
// @ts-ignore — 没有官方 types,我们自己声明形状
const qrMatrix=(_url:string,_options?:unknown):number[][]=>[]; // Standalone card has no public URL/QR.

export type ShareCardInput = {
  bio: string;
  asked: Record<string, number>;
  bookmarks: string[];
  quotes: { philosopherId: string; quoteIndex: number }[];
  notes: { philosopherId: string; note: string }[];
  recentAssistant: { philosopherId: string; text: string } | null;
  recentUser: string;
  theme?: ThemeId; // 不传则默认「米黄」
  /** 用于底部 QR 码的绝对 URL(可选)。不传则不渲染 QR。 */
  origin?: string;
  /** 服务端 AI 提炼出的「知识卡片」摘要(可选,有就优先用)。 */
  summary?: KnowledgeSummary;
};

/**
 * AI 提炼后的「知识卡片」内容。
 * - headline: 12 字内主标题(如「上帝之死」)
 * - oneLine:  一句话核心主张(20-40 字,适合做金句)
 * - points:   2-4 条要点,每条 ≤24 字
 * - keywords: 2-4 个标签
 * 若 summary 缺省,SVG 渲染器会降级到启发式(直接显示对话节选)。
 */
export type KnowledgeSummary = {
  headline: string;
  oneLine: string;
  points: string[];
  keywords: string[];
};

// ===== 4 套主题 =====
export type ThemeId = "rice" | "jade" | "twilight" | "noir";

export type Theme = {
  id: ThemeId;
  name: string;
  bg: string; // 纸面底色(用于 resvg 的 background)
  paperPattern: string; // 米纹 pattern 内 fill 颜色
  riceDots: string; // 米纹粒颜色
  border: string; // 边框颜色
  borderSoft: string; // 内层细边框
  ink: string; // 主文字色(深)
  inkSoft: string; // 次文字色
  inkMute: string; // 灰文字
  seal: string; // 朱砂印主色
  sealText: string; // 朱砂印字色(印上的字)
  panel: string; // 看板底色
  panelBorder: string;
  hairline: string; // 看板分隔线
  deco: string; // 题头短线/装饰线
  textOnDark: boolean; // 玄色主题需要把「印字」从米色改为黑
  stampBorder: string; // 看板、节选块的描边色(玄色下变金)
};

export const THEMES: Record<ThemeId, Theme> = {
  rice: {
    id: "rice",
    name: "檀褐",
    bg: "#3A2E25",          // 深檀木底
    paperPattern: "#3A2E25",
    riceDots: "#5A4A3A",    // 米纹弱化
    border: "#C9B58C",      // 暖金边
    borderSoft: "#8E7B5C",
    ink: "#EFE6D2",         // 主字米色
    inkSoft: "#B8A786",     // 次字暖驼
    inkMute: "#7A6A55",     // 灰文字(弱)
    seal: "#8E3A2E",        // 暗朱砂
    sealText: "#EFE6D2",
    panel: "#2E2419",       // 深一档的看板
    panelBorder: "#8E7B5C",
    hairline: "#8E7B5C",
    deco: "#8E3A2E",
    textOnDark: true,
    stampBorder: "#8E7B5C",
  },
  jade: {
    id: "jade",
    name: "青灰",
    bg: "#2F3A3C",          // 深青灰底
    paperPattern: "#2F3A3C",
    riceDots: "#4A5557",
    border: "#A8B2A0",      // 哑光银绿边
    borderSoft: "#6F7A6E",
    ink: "#E8EAE0",         // 米白字
    inkSoft: "#B5BCAE",
    inkMute: "#7A8478",
    seal: "#8E5A3E",        // 古铜朱砂
    sealText: "#E8EAE0",
    panel: "#243032",
    panelBorder: "#6F7A6E",
    hairline: "#6F7A6E",
    deco: "#8E5A3E",
    textOnDark: true,
    stampBorder: "#6F7A6E",
  },
  twilight: {
    id: "twilight",
    name: "玄青",
    bg: "#1F2A38",          // 深蓝灰底
    paperPattern: "#1F2A38",
    riceDots: "#34465A",
    border: "#B8924B",      // 暖金边(沉稳)
    borderSoft: "#7E6638",
    ink: "#E6DFC8",         // 暖米字
    inkSoft: "#B6A98A",
    inkMute: "#7A6E55",
    seal: "#7A5A8E",        // 紫铜
    sealText: "#E6DFC8",
    panel: "#16202B",
    panelBorder: "#7E6638",
    hairline: "#7E6638",
    deco: "#7A5A8E",
    textOnDark: true,
    stampBorder: "#7E6638",
  },
  noir: {
    id: "noir",
    name: "玄铁",
    bg: "#13110F",          // 近乎纯黑
    paperPattern: "#13110F",
    riceDots: "#2A2520",
    border: "#8C7942",      // 哑金边(降低亮度)
    borderSoft: "#5E5028",
    ink: "#DCD2BC",         // 米字(略压暗)
    inkSoft: "#B5A98A",
    inkMute: "#7A6E55",
    seal: "#9E4636",        // 暗朱砂
    sealText: "#DCD2BC",
    panel: "#1C1916",
    panelBorder: "#5E5028",
    hairline: "#5E5028",
    deco: "#9E4636",
    textOnDark: true,
    stampBorder: "#5E5028",
  },
};

export const THEME_LIST: Theme[] = [
  THEMES.rice,
  THEMES.jade,
  THEMES.twilight,
  THEMES.noir,
];

const W = 800;
const H = 1200;

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function avatarSvg(p: Philosopher, cx: number, cy: number, r: number): string {
  const skin = p.id === "marx" || p.id === "nietzsche" || p.id === "sartre" ? "#c89878" : "#d4b696";
  const headR = r * 0.22;
  const bodyTop = cy + headR - 2;
  const bodyBot = cy + r * 0.95;
  const bodyLeft = cx - r * 0.55;
  const bodyRight = cx + r * 0.55;
  return `
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.color}"/>
    <circle cx="${cx}" cy="${cy - r * 0.18}" r="${headR}" fill="${skin}"/>
    <path d="M${bodyLeft} ${bodyBot} L${bodyLeft + 6} ${bodyTop} Q${cx} ${cy - r * 0.05} ${bodyRight - 6} ${bodyTop} L${bodyRight} ${bodyBot} Z" fill="${p.accent}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${p.accent}" stroke-width="1" opacity="0.6"/>
  `;
}

function truncate(s: string, max: number): string {
  if (!s) return "";
  if (s.length <= max) return s;
  return s.slice(0, max) + "…";
}

function wrapText(s: string, perLine: number): string[] {
  if (!s) return [""];
  const out: string[] = [];
  let cur = "";
  for (const ch of s) {
    cur += ch;
    if (cur.length >= perLine) {
      out.push(cur);
      cur = "";
    }
  }
  if (cur.length > 0) out.push(cur);
  return out;
}

/**
 * 推荐下一位哲人:
 * - 优先:用户没问过的(asked=0),随机选一位
 * - 备选:所有都问过,则取问得最少的那位
 * 用 deterministic hash based on today's date + count,使同一用户同一天看到稳定推荐
 */
export function recommendNext(asked: Record<string, number>): Philosopher | null {
  const all = getAllPhilosophers();
  const notChatted = all.filter((p) => !asked[p.id] || asked[p.id] === 0);
  let pool = notChatted;
  if (pool.length === 0) {
    // 全聊过 → 选 asked 最少的一位
    pool = [...all].sort(
      (a, b) => (asked[a.id] ?? 0) - (asked[b.id] ?? 0)
    );
  }
  if (pool.length === 0) return null;

  // 同一用户同一天看到同一推荐(基于 date+user-count 的 hash)
  const today = new Date();
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate();
  const totalChatted = Object.values(asked).reduce((s, n) => s + (n ?? 0), 0);
  const idx = Math.abs((seed * 31 + totalChatted * 17) % pool.length);
  return pool[idx];
}

export function buildShareCardSVG(input: ShareCardInput): string {
  const t = THEMES[input.theme ?? "rice"] ?? THEMES.rice;
  const {
    bio,
    asked,
    bookmarks,
    quotes,
    notes,
    recentAssistant,
    recentUser,
    origin,
    summary,
  } = input;

  // === 汇总数据 ===
  const askedTotal = Object.values(asked).reduce((s, n) => s + (n ?? 0), 0);
  const allPhilo = getAllPhilosophers();
  const chatted = allPhilo.filter((p) => (asked[p.id] ?? 0) > 0);
  chatted.sort((a, b) => (asked[b.id] ?? 0) - (asked[a.id] ?? 0));
  const topPhilo = chatted.slice(0, 5);
  const otherCount = chatted.length - topPhilo.length;

  // 显示用签名
  let displayBio = bio?.trim();
  let bioSource = "";
  if (!displayBio) {
    if (quotes.length > 0) {
      const q = quotes[quotes.length - 1];
      const p = getPhilosopherById(q.philosopherId);
      if (p && p.quotes[q.quoteIndex]) {
        displayBio = p.quotes[q.quoteIndex];
        bioSource = `— ${p.name}`;
      }
    }
  }
  if (!displayBio) {
    displayBio = "我还在找一句话,把自己写下来。";
    bioSource = "— 自己";
  }
  if (!bioSource) bioSource = "— 自己写的";

  const notesCount = notes.filter((n) => n.note.trim().length > 0).length;

  // === 下一位推荐 ===
  const allPhiloForReco = getAllPhilosophers();
  const notChattedCount = allPhiloForReco.filter(
    (p) => !asked[p.id] || asked[p.id] === 0
  ).length;
  const nextPhilo = recommendNext(asked);
  const nextLabel = notChattedCount > 0
    ? "下一位 · 你还没拜访过"
    : "下一位 · 你问得最少";
  const nextSection = nextPhilo
    ? `
      <g transform="translate(60,1010)">
        <rect x="0" y="0" width="680" height="68" fill="${t.panel}" stroke="${t.panelBorder}" stroke-width="0.5"/>
        <g transform="translate(28,34)">
          ${avatarSvg(nextPhilo, 0, 0, 24)}
        </g>
        <g transform="translate(80,16)">
          <text x="0" y="0" font-size="10" fill="${t.inkMute}" letter-spacing="3">${escapeXml(nextLabel)}</text>
          <text x="0" y="22" font-size="16" fill="${t.ink}" font-weight="bold">${escapeXml(nextPhilo.name)}</text>
          <text x="120" y="22" font-size="11" fill="${t.inkMute}">${escapeXml(nextPhilo.era)}</text>
        </g>
        <text x="80" y="56" font-size="12" fill="${t.inkSoft}" font-style="italic">「${escapeXml(
          truncate(nextPhilo.tagline, 32)
        )}」</text>
        <g transform="translate(560,34)">
          <rect x="0" y="-14" width="100" height="28" fill="${t.seal}" rx="0"/>
          <text x="50" y="4" text-anchor="middle" font-size="12" fill="${
            t.textOnDark ? t.ink : t.sealText
          }" font-weight="bold">去拜访 →</text>
        </g>
      </g>
    `
    : "";

  // === 头部 ===
  const header = `
    <g transform="translate(60,80)">
      <rect x="0" y="0" width="60" height="60" fill="${t.seal}"/>
      <text x="30" y="34" text-anchor="middle" font-size="28" fill="${t.sealText}" font-weight="bold">门</text>
      <text x="30" y="52" text-anchor="middle" font-size="9" fill="${t.sealText}" letter-spacing="2">哲学小屋</text>
    </g>
    <text x="140" y="100" font-size="13" fill="${t.inkMute}" letter-spacing="6">PHILOSOPHY CABIN · 我的一页</text>
    <text x="140" y="132" font-size="32" fill="${t.ink}" letter-spacing="3" font-weight="bold">我此刻相信</text>
  `;

  // === 签名 ===
  const bioLines = wrapText(displayBio, 14);
  const bioLinesSvg = bioLines
    .slice(0, 2)
    .map(
      (ln, i) =>
        `<text x="0" y="${60 + i * 56}" font-size="40" fill="${t.ink}" font-style="italic">「${escapeXml(
          ln
        )}」</text>`
    )
    .join("");
  const bioSection = `
    <g transform="translate(60,180)">
      <line x1="0" y1="0" x2="40" y2="0" stroke="${t.deco}" stroke-width="2"/>
      ${bioLinesSvg}
      <text x="0" y="${
        60 + Math.min(bioLines.length, 2) * 56 + 8
      }" font-size="13" fill="${t.inkMute}" letter-spacing="2">${escapeXml(
    bioSource
  )}</text>
    </g>
  `;

  // === 4 格看板 ===
  const stats = [
    { label: "问过", value: askedTotal, sub: "次对谈" },
    { label: "收藏", value: bookmarks.length, sub: "位哲人" },
    { label: "语录", value: quotes.length, sub: "句收藏" },
    { label: "笔记", value: notesCount, sub: "篇心得" },
  ];
  const statsCells = stats
    .map((s, i) => {
      const x = 20 + i * 165;
      const sep =
        i < 3
          ? `<line x1="${x + 145}" y1="20" x2="${x + 145}" y2="100" stroke="${t.hairline}" stroke-width="0.4" opacity="0.4"/>`
          : "";
      return `
        <g transform="translate(${x},30)">
          <text x="0" y="0" font-size="11" fill="${t.inkMute}" letter-spacing="3">${s.label}</text>
          <text x="0" y="50" font-size="44" fill="${t.ink}" font-weight="bold">${s.value}</text>
          <text x="0" y="72" font-size="10" fill="${t.inkMute}" letter-spacing="1">${s.sub}</text>
        </g>
        ${sep}
      `;
    })
    .join("");
  const statsSection = `
    <g transform="translate(60,420)">
      <rect x="0" y="0" width="680" height="120" fill="${t.panel}" stroke="${t.panelBorder}" stroke-width="0.5"/>
      ${statsCells}
    </g>
  `;

  // === 哲人头像时间线 ===
  const philoCells = topPhilo
    .map((p, i) => {
      const x = i * 120;
      const count = asked[p.id] ?? 0;
      return `
        <g transform="translate(${x},0)">
          ${avatarSvg(p, 50, 50, 50)}
          <text x="50" y="125" text-anchor="middle" font-size="13" fill="${t.ink}">${escapeXml(
            p.name
          )}</text>
          <text x="50" y="143" text-anchor="middle" font-size="11" fill="${t.seal}">× ${count}</text>
        </g>
      `;
    })
    .join("");
  const otherCell =
    otherCount > 0
      ? `
        <g transform="translate(${topPhilo.length * 120},0)" opacity="0.45">
          <circle cx="50" cy="50" r="50" fill="none" stroke="${t.border}" stroke-width="1" stroke-dasharray="3,3"/>
          <text x="50" y="62" text-anchor="middle" font-size="42" fill="${t.inkMute}">…</text>
          <text x="50" y="125" text-anchor="middle" font-size="13" fill="${t.inkMute}">+${otherCount} 位</text>
          <text x="50" y="143" text-anchor="middle" font-size="11" fill="${t.inkMute}">未对谈</text>
        </g>
      `
      : "";
  const philoSection = `
    <g transform="translate(60,580)">
      <text x="0" y="0" font-size="11" fill="${t.inkMute}" letter-spacing="6">我拜访过</text>
      <text x="0" y="40" font-size="26" fill="${t.ink}" letter-spacing="2">${chatted.length} / ${
    allPhilo.length
  } 位哲人</text>
      <g transform="translate(0,80)">
        ${philoCells}
        ${otherCell}
      </g>
    </g>
  `;

  // === 知识卡片(替代旧的「贴一段对话原文」节选)===
  // 优先用 AI 提炼出的 summary;没有则降级到「对话节选」旧版式。
  let recentSection = "";
  if (summary && (summary.headline || summary.oneLine || summary.points.length)) {
    const pp = recentAssistant
      ? getPhilosopherById(recentAssistant.philosopherId)
      : null;
    const era = pp?.era ?? "";
    const tagline = pp?.tagline ?? "";
    const headline = truncate(summary.headline || "一页哲学", 14);
    const oneLine = wrapText(summary.oneLine || "", 18).slice(0, 3);
    const points = (summary.points || [])
      .map((p) => p.trim())
      .filter(Boolean)
      .slice(0, 4)
      .map((p) => truncate(p, 30));
    const keywords = (summary.keywords || [])
      .map((k) => k.trim())
      .filter(Boolean)
      .slice(0, 4);

    // 大字主标题块
    const headlineSvg = `
      <text x="0" y="36" font-size="44" fill="${t.ink}" font-weight="bold" letter-spacing="4">${escapeXml(
        headline
      )}</text>
      <line x1="0" y1="58" x2="48" y2="58" stroke="${t.deco}" stroke-width="2"/>
    `;

    // 来源标(哲人 + 时代)
    const sourceSvg = pp
      ? `<text x="0" y="-12" font-size="10" fill="${t.inkMute}" letter-spacing="3">${
          tagline ? escapeXml(truncate(tagline, 28)) : escapeXml(pp.name)
        }<tspan dx="10" fill="${t.seal}">· ${escapeXml(pp.name)} · ${escapeXml(
          era
        )}</tspan></text>`
      : "";

    // 一句话金句
    const oneLineSvg = oneLine
      .map(
        (ln, i) =>
          `<text x="0" y="${88 + i * 30}" font-size="22" fill="${t.inkSoft}" font-style="italic">「${escapeXml(
            ln
          )}」</text>`
      )
      .join("");

    // 要点列表(每行一条,前面打勾)
    const pointsSvg = points
      .map(
        (p, i) =>
          `<g transform="translate(0,${150 + i * 30})">
            <rect x="0" y="-12" width="4" height="4" fill="${t.seal}"/>
            <text x="16" y="0" font-size="15" fill="${t.ink}">${escapeXml(p)}</text>
          </g>`
      )
      .join("");

    // 关键词(右下小标)
    const keywordSvg = keywords.length
      ? keywords
          .map((k, i) => {
            const x = i * 90;
            return `
              <g transform="translate(${x},0)">
                <rect x="0" y="-14" width="78" height="22" fill="${t.panel}" stroke="${t.panelBorder}" stroke-width="0.4" rx="2"/>
                <text x="39" y="2" text-anchor="middle" font-size="11" fill="${t.inkSoft}" letter-spacing="2">${escapeXml(
                  truncate(k, 8)
                )}</text>
              </g>
            `;
          })
          .join("")
      : "";

    recentSection = `
      <g transform="translate(60,820)">
        <text x="0" y="0" font-size="11" fill="${t.inkMute}" letter-spacing="6">这一页的哲学</text>
        <g transform="translate(0,32)">
          ${sourceSvg}
          ${headlineSvg}
          ${oneLineSvg}
          ${pointsSvg}
        </g>
        ${
          keywordSvg
            ? `<g transform="translate(0,${168 + Math.max(0, points.length - 2) * 30})">${keywordSvg}</g>`
            : ""
        }
      </g>
    `;
  } else if (recentUser || recentAssistant) {
    // 降级路径:没拿到 summary,沿用旧版式(贴一段对话原文,只是更克制)
    const pp = recentAssistant
      ? getPhilosopherById(recentAssistant.philosopherId)
      : null;
    const userQ = recentUser ? truncate(recentUser, 24) : "";
    const assistA = recentAssistant
      ? truncate(recentAssistant.text, 56)
      : "";
    recentSection = `
      <g transform="translate(60,820)">
        <text x="0" y="0" font-size="11" fill="${t.inkMute}" letter-spacing="6">最近一次对谈</text>
        <rect x="0" y="20" width="680" height="180" fill="${t.panel}" stroke="${t.panelBorder}" stroke-width="0.5"/>
        <g transform="translate(24,52)">
          <text x="0" y="0" font-size="10" fill="${t.inkMute}" letter-spacing="3">我问${
            pp ? ` / ${pp.name} 答` : ""
          }</text>
          <text x="0" y="36" font-size="20" fill="${t.ink}" font-style="italic">${
            userQ ? `"${escapeXml(userQ)}"` : "（无提问记录）"
          }</text>
          ${
            pp
              ? `<text x="0" y="86" font-size="10" fill="${t.inkMute}" letter-spacing="3">他/她答</text>
                 <text x="0" y="116" font-size="14" fill="${t.ink}">${
                   assistA ? escapeXml(assistA) : ""
                 }</text>`
              : ""
          }
        </g>
      </g>
    `;
  }

  // === 落款 + QR ===
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(
    2,
    "0"
  ).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
  const stampInner = t.textOnDark ? t.ink : t.sealText;
  const stampLabel = t.textOnDark ? t.ink : t.sealText;

  // 渲染 QR(纯 JS 同步,CPU 毫秒级)
  let qrPath = "";
  let qrUrl = "";
  if (origin) {
    qrUrl = `${origin.replace(/\/$/, "")}/me`;
    try {
      // @ts-ignore — qr-image 的 types 不完整
      const matrix = qrMatrix(qrUrl, { ec_level: "M", margin: 1 });
      // qr-image 的 matrix() 返回二维数组 matrix[row][col],每格 0/1
      const size = (matrix[0] as number[]).length;
      const cell = 100 / (size + 2); // QR 区 100×100,留 1 module 边距
      let path = "";
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (matrix[y][x]) {
            const px = x * cell;
            const py = y * cell;
            path += `M${px.toFixed(2)} ${py.toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h${(-cell).toFixed(2)}z`;
          }
        }
      }
      qrPath = `<path d="${path}" fill="${t.ink}"/>`;
    } catch (e) {
      console.error("[share-card] qr render failed:", e);
      qrPath = "";
    }
  }

  // QR 块(右下角 110x110,带白底小框便于扫码)
  const qrBlock = qrPath
    ? `
    <g transform="translate(620,1070)">
      <rect x="0" y="0" width="110" height="110" fill="${t.sealText}" stroke="${t.border}" stroke-width="0.6" opacity="0.95"/>
      <g transform="translate(5,5) scale(1)">
        ${qrPath}
      </g>
      <text x="55" y="124" text-anchor="middle" font-size="9" fill="${t.inkMute}" letter-spacing="3">扫码带走 →</text>
    </g>
  `
    : "";

  const footer = `
    <g transform="translate(60,1100)">
      <line x1="0" y1="0" x2="680" y2="0" stroke="${t.border}" stroke-width="0.4" opacity="0.4"/>
      <text x="0" y="32" font-size="12" fill="${t.inkMute}" letter-spacing="4">${dateStr} · 于哲学小屋 · ${t.name}</text>
      <text x="0" y="56" font-size="10" fill="${t.inkMute}" font-style="italic">思想文化普及 · 不构成专业建议</text>
    </g>
    <g transform="translate(700,1050)">
      <rect x="0" y="0" width="36" height="36" fill="${t.seal}"/>
      <text x="18" y="18" text-anchor="middle" font-size="14" fill="${stampInner}" font-weight="bold">信</text>
      <text x="18" y="30" text-anchor="middle" font-size="9" fill="${stampLabel}" letter-spacing="2">我思</text>
    </g>
    ${qrBlock}
  `;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Georgia, 'Noto Serif SC', 'Songti SC', serif">
  <defs>
    <pattern id="rice" patternUnits="userSpaceOnUse" width="40" height="40">
      <rect width="40" height="40" fill="${t.paperPattern}"/>
      <circle cx="6" cy="6" r="0.6" fill="${t.riceDots}" opacity="0.5"/>
      <circle cx="22" cy="14" r="0.4" fill="${t.riceDots}" opacity="0.4"/>
      <circle cx="34" cy="26" r="0.5" fill="${t.riceDots}" opacity="0.5"/>
      <circle cx="12" cy="32" r="0.3" fill="${t.riceDots}" opacity="0.4"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#rice)"/>
  <rect x="30" y="30" width="${W - 60}" height="${
    H - 60
  }" fill="none" stroke="${t.border}" stroke-width="1" opacity="0.4"/>
  <rect x="36" y="36" width="${W - 72}" height="${
    H - 72
  }" fill="none" stroke="${t.borderSoft}" stroke-width="0.5" opacity="0.25"/>
  ${header}
  ${bioSection}
  ${statsSection}
  ${philoSection}
  ${recentSection}
  ${nextSection}
  ${footer}
</svg>`;
}
