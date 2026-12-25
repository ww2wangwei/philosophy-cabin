// 不带 "use client",服务端/客户端都可用。
// 注意:这是浏览器 storage + 编/解码,被客户端组件调用,
// 编码函数供 `apiFetch` 写入 X-Settings header;
// 解码函数供服务端路由读取 header 中的 settings。

export type ModelSettings = {
  apiKey: string;
  baseURL: string;
  model: string;
};

export const DEFAULT_SETTINGS: ModelSettings = {
  apiKey: "",
  baseURL: "https://api.deepseek.com/v1",
  model: "deepseek-chat",
};

export function settingsToHeader(s: ModelSettings): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(s))));
}

export function headerToSettings(h: string | null): ModelSettings | null {
  if (!h) return null;
  try {
    const json = decodeURIComponent(escape(atob(h)));
    return JSON.parse(json) as ModelSettings;
  } catch {
    return null;
  }
}