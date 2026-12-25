import { headerToSettings, type ModelSettings } from "@/lib/settings-shared";
import OpenAI from "openai";

/**
 * 读取请求里的"用户设置"优先级:
 *   1. X-Settings header (浏览器配置)
 *   2. process.env (服务端 .env.local)
 * 返回 {apiKey, baseURL, model} 与一个 OpenAI 实例。
 */
export function resolveConfig(req: Request): {
  apiKey: string | null;
  baseURL: string;
  model: string;
  client: OpenAI | null;
  source: "header" | "env";
} {
  const fromHeader = headerToSettings(req.headers.get("x-settings"));
  const envApiKey = process.env.OPENAI_API_KEY || null;
  const envBaseURL = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  const envModel = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const apiKey = (fromHeader?.apiKey || envApiKey || "").trim();
  const baseURL = (fromHeader?.baseURL || envBaseURL).trim();
  const model = (fromHeader?.model || envModel).trim();
  const source: "header" | "env" = fromHeader?.apiKey ? "header" : "env";

  if (!apiKey) {
    return { apiKey: null, baseURL, model, client: null, source };
  }
  const client = new OpenAI({ apiKey, baseURL });
  return { apiKey, baseURL, model, client, source };
}