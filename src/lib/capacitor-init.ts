/**
 * Capacitor / Android 原生壳初始化
 *
 * 只在原生环境(Android / iOS)生效,Web 端是 no-op。
 * 导入这个模块后,会自动:
 *   - 把状态栏设成深色背景(DARK style)+ 透明 overlay,跟 web 端暗色主题匹配
 *   - 不锁 WebView 上下边距,让 hero / 沉浸式背景填到状态栏下
 */

import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";

export async function initCapacitor() {
  if (!Capacitor.isNativePlatform()) return;

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    // 透明 + overlay 到 WebView(让背景图填到状态栏后面)
    await StatusBar.setOverlaysWebView({ overlay: false });
  } catch (e) {
    console.warn("[capacitor] StatusBar init failed:", e);
  }
}