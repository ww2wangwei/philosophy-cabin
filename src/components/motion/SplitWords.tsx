"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef, type ReactNode } from "react";

const easeOut = [0.22, 1, 0.36, 1] as const;

/**
 * 把一段文字拆成更小的"块"(中文按字、英文按词、标点也独立)。
 * 这样 stagger 时节奏自然,而不是整段一起弹。
 */
function tokenize(text: string): string[] {
  // 拆分规则:
  //   1. 中文连续字之间也切(让每个字都是独立 token)
  //   2. 英文/数字连续不切(英文按词)
  //   3. 空白折叠为单个空格
  //   4. 中文标点单独成 token(让标点也能单独 stagger)
  const tokens: string[] = [];
  let buffer = "";
  const flushBuffer = () => {
    if (buffer) {
      tokens.push(buffer);
      buffer = "";
    }
  };
  const isCJK = (c: string) => /[\u3400-\u9FFF\uF900-\uFAFF]/.test(c);
  const isWhitespace = (c: string) => /\s/.test(c);
  const isCJKPunct = (c: string) =>
    /[\u3000-\u303F\uFF00-\uFFEF、。,.\!?;:·…—\-—]/.test(c);
  for (const ch of text) {
    if (isWhitespace(ch)) {
      flushBuffer();
      tokens.push(" ");
    } else if (isCJK(ch) || isCJKPunct(ch)) {
      flushBuffer();
      tokens.push(ch);
    } else {
      buffer += ch;
    }
  }
  flushBuffer();
  return tokens.filter((t, i, arr) => !(t === " " && arr[i - 1] === " "));
}

export type ScrollWordsProps = {
  text: string;
  className?: string;
  wordClassName?: string;
  staggerDelay?: number;
  delayStart?: number;
  amount?: number;
};

/**
 * <ScrollWords>:把一段文字拆成 token,逐个从下方"升起"。
 * noho.ink 的招牌动作。
 */
export function ScrollWords({
  text,
  className = "",
  wordClassName = "",
  staggerDelay = 0.06,
  delayStart = 0,
  amount = 0.4,
}: ScrollWordsProps) {
  const tokens = tokenize(text);
  return (
    <span className={className}>
      {tokens.map((t, i) => {
        if (t === " ") {
          return (
            <span key={i} aria-hidden>
              {" "}
            </span>
          );
        }
        return (
          <span
            key={i}
            className="inline-block overflow-hidden align-baseline"
          >
            <motion.span
              initial={{ y: "115%" }}
              whileInView={{ y: "0%" }}
              viewport={{ once: true, amount }}
              transition={{
                duration: 0.85,
                ease: easeOut,
                delay: delayStart + i * staggerDelay,
              }}
              className={"inline-block " + wordClassName}
            >
              {t}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

/**
 * <ParallaxY>:整块元素沿滚动做 y 位移。
 * 设 disabled 时退化为普通容器(避免在 hero 第一屏误触发)。
 */
export function ParallaxY({
  children,
  offset = 60,
  className = "",
  disabled = false,
}: {
  children: ReactNode;
  offset?: number;
  className?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 0.5, 1], [
    offset / 2,
    0,
    -offset / 2,
  ]);
  // disabled 时,y 强制返回 0(避免在第一屏误触发的 +offset/2 偏移)
  const finalY = disabled ? 0 : y;
  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y: finalY }}>{children}</motion.div>
    </div>
  );
}

/**
 * <ScrollFade>:整段在视口里随滚动慢慢显现/隐退。
 * 默认只在视口"外"时出现;用于把整段 fade in 时用。
 */
export function ScrollFade({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const opacity = useTransform(scrollYProgress, [0, 0.3, 0.7, 1], [0, 1, 1, 0]);
  return (
    <motion.div ref={ref} style={{ opacity }} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * <ScrollClipReveal>:一个文字块在滚到中线时由"门帘"从底升起。
 * 适合 hero 大字 —— 把每一行包在 overflow:hidden 的容器内,行本身 y 从 100% → 0%。
 */
export function ScrollClipReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={"block overflow-hidden " + className}>
      <motion.span
        initial={{ y: "100%" }}
        whileInView={{ y: "0%" }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1.0, ease: easeOut, delay }}
        className="block"
      >
        {children}
      </motion.span>
    </span>
  );
}

/**
 * <StaggerLines>:把 children 视作一组行,逐行 stagger 入场。
 * 必须把每个 child 用 <StaggerLine /> 包裹(或 children 是 motion 子元素)。
 */
export function StaggerLines({
  children,
  delay = 0.08,
  amount = 0.3,
  className = "",
  staggerOnce = true,
}: {
  children: ReactNode;
  delay?: number;
  amount?: number;
  className?: string;
  staggerOnce?: boolean;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: staggerOnce, amount }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: delay } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerLine({
  children,
  className = "",
  y = 28,
  duration = 0.85,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  duration?: number;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y },
        show: {
          opacity: 1,
          y: 0,
          transition: { duration, ease: easeOut },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
