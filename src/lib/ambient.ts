"use client";

/**
 * 环境音播放器 —— 公开发行版使用原创程序化环境音和许可清晰的 CC0 爵士乐录音。
 *
 * 素材来源和生成方式见 public/ambient/CREDITS.md。
 *
 * 用法:
 *   const a = createAmbient("rain");
 *   a.start(); a.stop();
 */

export type AmbientId = "rain" | "wind" | "silence" | "incense" | "music" | "bgm";

const SRC: Record<AmbientId, string> = {
  rain: "/ambient/rain.wav",
  wind: "/ambient/wind.wav",
  incense: "/ambient/incense.wav",
  music: "/ambient/room.wav",
  bgm: "/ambient/bgm.mp3",
  silence: "", // 占位,不会加载
};

type AmbientHandle = {
  start(): void;
  stop(): void;
  setVolume(v: number): void; // 0-1
  getVolume(): number;
};

export function createAmbient(id: AmbientId): AmbientHandle {
  // silence:返回 no-op handle
  if (id === "silence" || !SRC[id]) {
    return {
      start() {},
      stop() {},
      setVolume() {},
      getVolume() {
        return 0;
      },
    };
  }

  const audio = new Audio(SRC[id]);
  audio.loop = true;
  audio.preload = "auto";
  audio.crossOrigin = "anonymous";
  // 真实曲子(BGM)比纯环境音更低,留更多对话空间
  audio.volume = id === "bgm" ? 0.18 : 0.25;
  let started = false;

  return {
    start() {
      if (started) {
        // 已启动过,如果 pause 了则继续
        audio.play().catch(() => {});
        return;
      }
      started = true;
      audio.currentTime = 0;
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch((e) => {
          // autoplay 被浏览器拦了,等用户再交互一次
          console.warn("[ambient] play() rejected:", e);
        });
      }
    },
    stop() {
      audio.pause();
      audio.currentTime = 0;
    },
    setVolume(v: number) {
      audio.volume = Math.max(0, Math.min(1, v));
    },
    getVolume() {
      return audio.volume;
    },
  };
}

/** 中文标签 */
export const AMBIENT_LABEL: Record<AmbientId, string> = {
  rain: "雨打窗",
  wind: "风过林",
  silence: "静默",
  incense: "颂钵",
  music: "书房底噪",
  bgm: "咖啡曲",
};