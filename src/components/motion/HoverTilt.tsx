"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import { useRef, type ReactNode } from "react";

/**
 * <HoverTilt>:鼠标 hover 时按位置产生轻微 2D 位移 + 缩放。
 * 用 2D translateY/translateX 代替 3D rotateX/Y —— 避免和头像 ring / shadow 冲突。
 */
export function HoverTilt({
  children,
  className = "",
  maxPx = 4,
  scale = 1.05,
}: {
  children: ReactNode;
  className?: string;
  maxPx?: number;
  scale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 200, damping: 18 });
  const sy = useSpring(my, { stiffness: 200, damping: 18 });

  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        mx.set(((e.clientX - r.left) / r.width - 0.5) * 2 * maxPx);
        my.set(((e.clientY - r.top) / r.height - 0.5) * 2 * maxPx);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      whileHover={{ scale }}
      transition={{ type: "spring", stiffness: 200, damping: 18 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * <MagneticLink>:鼠标 hover 时"磁性吸附" —— 链接整体向光标方向轻移。
 */
export function MagneticLink({
  children,
  className = "",
  strength = 0.25,
  href,
  target,
  rel,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
  href?: string;
  target?: string;
  rel?: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 200, damping: 16 });
  const sy = useSpring(my, { stiffness: 200, damping: 16 });

  return (
    <motion.a
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (!r) return;
        const cx = e.clientX - (r.left + r.width / 2);
        const cy = e.clientY - (r.top + r.height / 2);
        mx.set(cx * strength);
        my.set(cy * strength);
      }}
      onMouseLeave={() => {
        mx.set(0);
        my.set(0);
      }}
      className={className}
      href={href}
      target={target}
      rel={rel}
      onClick={onClick}
    >
      {children}
    </motion.a>
  );
}

/**
 * <FloatIdle>:无操作时元素缓慢上下浮动。
 */
export function FloatIdle({
  children,
  className = "",
  amplitude = 6,
  duration = 4,
}: {
  children: ReactNode;
  className?: string;
  amplitude?: number;
  duration?: number;
}) {
  return (
    <motion.div
      animate={{ y: [0, -amplitude, 0] }}
      transition={{
        duration,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
