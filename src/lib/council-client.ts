"use client";
import { apiFetch } from "@/lib/api-client";
import type { Philosopher } from "@/data/philosophers";
import { stripThink } from "@/lib/strip-think";

export type CouncilPhase = "opening" | "rebuttal";

export type CouncilCallbacks = {
  onSwitch?: (p: Philosopher, index: number, phase: CouncilPhase) => void;
  onChunk?: (delta: string, p: Philosopher, index: number, phase: CouncilPhase) => void;
  onComplete?: (p: Philosopher, index: number, phase: CouncilPhase) => void;
  onError?: (message: string) => void;
  signal?: AbortSignal;
};

/**
 * 同台调用:服务端在流中插入 `event: start\ndata: {id,name}\n\n` 与
 * `event: done\ndata: {id}\n\n` 标记,普通 chunk 文本混在其中。
 * 这里用一个简单的行/事件状态机解析。
 */
export async function runCouncil(
  philosopherIds: string[],
  prompt: string,
  getPhilosopherById: (id: string) => Philosopher | undefined,
  cb: CouncilCallbacks
): Promise<void> {
  let res: Response;
  try {
    res = await apiFetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "council",
        philosopherIds,
        prompt,
        messages: [{ role: "user", content: prompt }],
      }),
      signal: cb.signal,
    });
  } catch (e) {
    cb.onError?.((e as Error).message || "网络异常");
    return;
  }

  if (!res.ok || !res.body) {
    let msg = `请求失败 (${res.status})`;
    try {
      const data = await res.json();
      msg = data.error || msg;
    } catch {
      /* noop */
    }
    cb.onError?.(msg);
    return;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let current: Philosopher | null = null;
  let currentIdx = -1;
  let currentPhase: CouncilPhase = "opening";

  // 行状态机:单 \n 分行;事件块以 \n\n 结束;buffer 拼到 \n\n 才提交
  function processBlock(block: string) {
    const lines = block.split(/\r?\n/);
    let pendingEvent: string | null = null;
    let pendingData: string[] = [];
    let freeText = "";

    for (const line of lines) {
      if (!line) continue;
      if (line.startsWith("event:")) {
        pendingEvent = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        pendingData.push(line.slice(5).trim());
      } else {
        // 普通文本行 — 转发给当前发言者
        freeText += (freeText && !freeText.endsWith("\n") ? "" : "") + line + "\n";
      }
    }

    // 处理事件
    if (pendingEvent) {
      try {
        const data = pendingData.join("\n");
        if (pendingEvent === "start") {
          const parsed = JSON.parse(data) as {
            id: string;
            name: string;
            phase?: CouncilPhase;
          };
          current = getPhilosopherById(parsed.id) || null;
          currentIdx = philosopherIds.indexOf(parsed.id);
          currentPhase = parsed.phase || currentPhase;
          if (current) cb.onSwitch?.(current, currentIdx, currentPhase);
        } else if (pendingEvent === "done") {
          if (current) cb.onComplete?.(current, currentIdx, currentPhase);
          current = null;
        }
      } catch {
        /* skip */
      }
    }

    // 把普通文本送给当前发言者
    const cleanText = stripThink(freeText);
    if (cleanText && current) {
      cb.onChunk?.(cleanText, current, currentIdx, currentPhase);
    } else if (cleanText && !current) {
      // 文本先于 start 事件到达(网络分块),当作占位转发给首位
      const first = getPhilosopherById(philosopherIds[0]);
      if (first) cb.onChunk?.(cleanText, first, 0, currentPhase);
    }
  }

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // 切走所有以 \n\n 结尾的完整事件块
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      processBlock(block);
    }
  }
  // 末尾残留
  if (buffer.trim()) {
    // 尝试作 JSON 错误
    try {
      const j = JSON.parse(buffer);
      if (j.error) cb.onError?.(j.error);
    } catch {
      // 否则当成末尾普通文本
      const tail = stripThink(buffer);
      if (tail) {
        if (current) {
          cb.onChunk?.(tail, current, currentIdx, currentPhase);
        } else {
          const first = getPhilosopherById(philosopherIds[0]);
          if (first) cb.onChunk?.(tail, first, 0, currentPhase);
        }
      }
    }
  }
}