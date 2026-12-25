"use client";

import { motion, type HTMLMotionProps, type Variants } from "framer-motion";
import type { ReactNode } from "react";

/**
 * 入场动画的几种预设 —— 仿 noho.ink 那种「文字与元素滚动入场,温柔、稳定」。
 * 用 framer-motion 的 whileInView:只在第一次进入视口时播放一次,
 * 再次滚动不重复,体验稳重。
 */

const easeOut = [0.22, 1, 0.36, 1] as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.9, ease: easeOut },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 1.1, ease: easeOut } },
};

/** 行/词的容器 stagger:子元素逐个 fadeUp */
export const stagger = (delay = 0.08): Variants => ({
  hidden: {},
  show: {
    transition: { staggerChildren: delay, delayChildren: 0.05 },
  },
});

/** 行/词元素本身 */
export const lineUp: Variants = {
  hidden: { opacity: 0, y: "100%" },
  show: {
    opacity: 1,
    y: "0%",
    transition: { duration: 0.8, ease: easeOut },
  },
};

/**
 * <Reveal>:单个元素滚动入场。默认 fadeUp,触发一次。
 */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  duration = 0.9,
  amount = 0.3,
  once = true,
  className,
  ...rest
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  duration?: number;
  amount?: number;
  once?: boolean;
  className?: string;
} & Omit<HTMLMotionProps<"div">, "variants" | "initial" | "whileInView">) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{ duration, ease: easeOut, delay }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * <RevealStagger>:把 children 视作一组行/词,逐行入场。
 * 每个 child 需要用 <Line /> 包裹,或者用 map 出来的 array 自动逐个动画。
 */
export function RevealStagger({
  children,
  delay = 0.08,
  amount = 0.25,
  className,
  ...rest
}: {
  children: ReactNode;
  delay?: number;
  amount?: number;
  className?: string;
} & Omit<HTMLMotionProps<"div">, "variants" | "initial" | "whileInView">) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: delay, delayChildren: 0.05 } },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** 子元素:必须在 RevealStagger 内,会沿 y 滑入 */
export function RevealLine({
  children,
  className,
  y = 24,
  duration = 0.85,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  duration?: number;
} & Omit<HTMLMotionProps<"div">, "variants">) {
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
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * <MaskReveal>:文字逐行"从底下滑出"的效果。
 * 适合大标题 —— 把每一行包在 overflow:hidden 的容器内,行本身 y 从 100% → 0%。
 */
export function MaskLine({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <span className={"block overflow-hidden " + (className ?? "")}>
      <motion.span
        initial={{ y: "110%" }}
        whileInView={{ y: "0%" }}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.95, ease: easeOut, delay }}
        className="block"
      >
        {children}
      </motion.span>
    </span>
  );
}
