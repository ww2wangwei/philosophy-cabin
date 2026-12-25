"use client";
import type { ReactNode } from "react";

/**
 * 自定义强调渲染:模型用「『词』」表示强调,这里转成带朱砂色高亮的 <mark>。
 * 返回 React 节点数组(直接交给 {xxx} 渲染)。
 *
 * 例:「道不远人,『事去不留』才是根本。」 → [
 *   "道不远人,", <mark>事去不留</mark>, "才是根本。"
 * ]
 *
 * markClassName 可选:不传则用默认朱砂色;沉浸场景传入金棕色。
 */
export function renderWithEmphasis(
  text: string,
  markClassName: string = ""
): ReactNode {
  if (!text) return text;
  // 匹配 「『...』」,非贪婪、避免跨行。
  const parts = text.split(/『([^』\n]+?)』/);
  const out: ReactNode[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      out.push(parts[i]);
    } else {
      out.push(
        <mark
          key={`em-${i}`}
          className={
            "rounded-sm px-0.5 font-medium " +
            (markClassName
              ? markClassName
              : "bg-vermilion/15 text-vermilion ring-1 ring-vermilion/30")
          }
        >
          {parts[i]}
        </mark>
      );
    }
  }
  return out;
}

/** 默认朱砂 mark,普通对话模式下使用 */
export const EMPHASIS_DEFAULT =
  "bg-vermilion/15 text-vermilion ring-1 ring-vermilion/30";
/** 沉浸模式(深褐底)下的金棕 mark */
export const EMPHASIS_IMMERSIVE =
  "bg-[#B8924B]/25 text-[#B8924B] ring-1 ring-[#B8924B]/50";