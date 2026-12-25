"use client";
import {cabin,isNative} from "@/lib/native-bridge";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Send,
  Loader2,
  Sparkles,
  Trash2,
  Copy,
  Check,
  Settings as SettingsIcon,
  RotateCcw,
  Bookmark,
  BookmarkCheck,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Mic,
  MicOff,
  Wind,
  CloudRain,
  AudioWaveform,
  Moon,
  Coffee,
  Music2,
} from "lucide-react";
import type { Philosopher } from "@/data/philosophers";
import type { ChatMessage } from "@/lib/philosophy";
import PhilosopherAvatar from "@/components/PhilosopherAvatar";
import { apiFetch } from "@/lib/api-client";
import { useChatHistory, useMarkAsked, useSaveKnowledgeCard, useIsCardSaved } from "@/lib/user-store";
import Link from "next/link";
import { createAmbient, AMBIENT_LABEL, type AmbientId } from "@/lib/ambient";
import {
  renderWithEmphasis,
  EMPHASIS_DEFAULT,
  EMPHASIS_IMMERSIVE,
} from "@/lib/render-emphasis";

type Props = {
  philosopher: Philosopher;
  mode: "philosopher";
};

const MAX_TURNS = 60; // 单次会话最多保留的来回数(防止 localStorage 超限)

/**
 * 兜底清洗:有些模型会输出 markdown 强调(**粗体**、*斜体*),前端没做 markdown 渲染,
 * 显示出来就是带星号的原文。这里把成对出现的强调符号去掉,留下纯文字。
 * 只处理成对且非贪婪的情形,不碰数学运算 (a*b 不会匹配,因为 a 和 * 之间没闭合)。
 */
function stripMarkdownEmphasis(s: string): string {
  if (!s) return s;
  // 先去掉成对 **...**(非贪婪),再去除成对 *...*(非贪婪)。
  // 中文/汉字环境下,星号基本只用于 markdown 强调,这样处理足够安全。
  return s
    .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
    .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1$2");
}

/**
 * 从系统可用 voice 里挑一个「自然、男」的中文 voice
 *
 * 策略:
 *  1. 只要中文(voice.lang 以 zh 开头,或名字带 Chinese/Mandarin/中文)
 *  2. 优先 Natural / Neural / Online / Enhanced / WaveNet(神经合成,
 *     明显比 legacy 的人声自然得多,微软的「云希 Natural」「云扬 Natural」
 *     都在这一类)
 *  3. 在 natural pool 里挑名字带男声关键词的(yunxi/yunyang/sin-ji/男...)
 *  4. 都没有就退回到 natural pool:首位(至少是自然声)
 *  5. 完全没有中文 voice 就返回 null,交给浏览器默认
 */
function pickChineseMaleVoice(
  voices: SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  const zhVoices = voices.filter(
    (v) =>
      /^zh/i.test(v.lang) ||
      /chinese|mandarin|cantonese|中文|普通话/i.test(v.name)
  );
  if (zhVoices.length === 0) return null;

  // 优先级:男声(任何品质) > 自然声 > 任意中文字母
  // (反过「自然 > 男」会导致只装了 Xiaoxiao(女自然声)时退到女声)
  const MALE =
    /yunxi|yunyang|yunjian|kangkang|haoxiang|sin-?ji|云希|云扬|云健|浩翔|康康|\bmale\b|男/i;
  const maleZh = zhVoices.find((v) => MALE.test(v.name));
  if (maleZh) return maleZh;

  const NATURAL = /natural|neural|online|enhanced|wavenet/i;
  const naturalZh = zhVoices.find((v) => NATURAL.test(v.name));
  if (naturalZh) return naturalZh;

  return zhVoices[0];
}

/** 判断 voice 名字是否是男声(用于动态调整 pitch/rate,女声的话降调更激进) */
function isMaleVoiceName(name: string): boolean {
  return /yunxi|yunyang|yunjian|kangkang|haoxiang|sin-?ji|云希|云扬|云健|浩翔|康康|\bmale\b|男/i.test(
    name
  );
}

export default function ChatBox({ philosopher, mode }: Props) {
  const [history, setHistory] = useChatHistory(philosopher.id);
  const markAsked = useMarkAsked();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // 语音朗读(TTS):Web Speech API
  // - 用户发送消息后,生成完毕的回复会自动朗读
  // - 每条 assistant 气泡下都有一个「朗读/停止」小按钮,放在「收藏」旁
  // - ttsSpeakingIdx:正在朗读哪条消息的下标,null 表示没在读
  const [ttsSpeakingIdx, setTtsSpeakingIdx] = useState<number | null>(null);
  const [ttsError,setTtsError]=useState<string|null>(null);
  const [autoVoice,setAutoVoice]=useState(true);
  const autoVoiceRef=useRef(true);
  const ttsGeneration=useRef(0);
  useEffect(()=>{try{const saved=localStorage.getItem("philosophy-cabin-auto-voice");if(saved==="off"){setAutoVoice(false);autoVoiceRef.current=false;}}catch{}},[]);
  function toggleAutoVoice(){const next=!autoVoiceRef.current;autoVoiceRef.current=next;setAutoVoice(next);try{localStorage.setItem("philosophy-cabin-auto-voice",next?"on":"off");}catch{}if(!next)ttsStop();}
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  // 云端朗读用的 <audio> 句柄(火山方舟返回的 audio/mpeg 在这里播)
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // 选定的 TTS voice(自然男声,挂载后异步由 voiceschanged 事件更新)—— 仅作浏览器 fallback 用
  const [ttsVoice, setTtsVoice] = useState<SpeechSynthesisVoice | null>(null);
  // 用 ref 跟踪最新 messages,这样在 sendMessage 异步收尾的自动朗读
  // 能拿到刚刚生成完的那条消息的下标(用来高亮对应气泡)
  const messagesRef = useRef<ChatMessage[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // 语音输入(STT):浏览器内置 SpeechRecognition,点击麦克风开始/停止
  // 识别过程中,识别到的 final + interim 文本会实时追加到 textarea,不覆盖已有内容
  const [isListening, setIsListening] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);
  const [sttPreview,setSttPreview]=useState("");
  const [sttHint,setSttHint]=useState("");
  const nativeVoiceActive=useRef(false);
  const nativeStopping=useRef(false);
  const nativeMounted=useRef(true);
  useEffect(()=>{
    nativeMounted.current=true;
    if(!isNative())return;
    const subs=[
      cabin.addListener("voiceState",v=>{if(!nativeMounted.current||!nativeVoiceActive.current)return;setSttPhase(v.state==="listening"?"listening":"processing");setSttHint(v.state==="listening"?"正在离线识别，点麦克风结束":v.state==="preparing"?"正在加载中文离线模型…":"正在整理识别文字…");}),
      cabin.addListener("voicePartial",v=>{if(nativeMounted.current&&nativeVoiceActive.current)setSttPreview(v.text);})
    ];
    return()=>{nativeMounted.current=false;nativeVoiceActive.current=false;nativeStopping.current=false;void cabin.cancelRecognition().catch(()=>{});void cabin.stopSpeech().catch(()=>{});for(const sub of subs)void sub.then(h=>h.remove()).catch(()=>{});};
  },[]);
  // sttPhase:idle=未启动 / listening=录音中 / processing=上传+识别中
  const [sttPhase, setSttPhase] = useState<"idle" | "listening" | "processing">("idle");
  const speechRecognitionRef = useRef<any>(null);
  // 点麦克风那一刻,记住输入框里已有文本,后面识别结果追加在它后面
  const sttBaseRef = useRef("");
  // Chrome 路径使用的 MediaRecorder 相关引用
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  // 探测 Chrome(在大陆 Web Speech API 访问不了 Google 云端,只能走云端 STT)
  const isChromeBrowser = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent;
    return /Chrome/.test(ua) && !/Edg|OPR|Brave/.test(ua);
  }, []);

  // 沉浸模式
  const [immersive, setImmersive] = useState(false);
  // 环境音:默认用哲人的 scene.ambient,没有就静默
  const defaultAmbient: AmbientId = (philosopher as any).scene?.ambient ?? "silence";
  const [ambient, setAmbient] = useState<AmbientId>(defaultAmbient);
  const [ambientOn, setAmbientOn] = useState(false);
  const ambientRef = useRef<ReturnType<typeof createAmbient> | null>(null);

  // 剧本开场:首次进入本哲人对话时插入一条「情境设定」系统消息
  const sceneSetting = (philosopher as any).scene?.setting as string | undefined;
  const sceneKey = `philosophy-cabin.scene-read.v1.${philosopher.id}`;
  const [sceneShown, setSceneShown] = useState(false);

  // 锁定 body 滚动(沉浸模式)
  useEffect(() => {
    if (!immersive) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [immersive]);

  // 第一次挂载:从历史恢复(非空);空历史 → 写一条欢迎语
  // 如果这位哲人有 scene 配置,且本地未标记读过,就在最前面插一条「情境设定」
  useEffect(() => {
    setHydrated(true);
    let alreadyRead = false;
    try {
      alreadyRead = !!localStorage.getItem(sceneKey);
    } catch {
      /* noop */
    }
    let initial: ChatMessage[];
    if (history.messages.length > 0) {
      initial = [...history.messages];
    } else {
      const greeting: ChatMessage = {
        role: "assistant",
        content: `我是${philosopher.name}。${philosopher.tagline}\n\n${philosopher.shortBio}\n\n在我这里,对话可以这样开始——你最近在想什么?`,
      };
      initial = [greeting];
    }
    if (sceneSetting && !alreadyRead) {
      const scene: ChatMessage = {
        role: "system",
        content: `【场景】${sceneSetting}`,
      };
      initial = [scene, ...initial];
      setSceneShown(true);
      console.info(
        "[ChatBox] 沉浸剧本已注入:",
        philosopher.id,
        sceneSetting.slice(0, 30)
      );
    } else if (!sceneSetting) {
      console.info("[ChatBox] 这位哲人没有 scene 配置:", philosopher.id);
    } else {
      console.info("[ChatBox] 已读过,跳过:", philosopher.id);
    }
    setMessages(initial);
    // 仅初次与切换时拉一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [philosopher.id]);

  // 把「剧本已读」标记存进 localStorage,下次不再插入
  useEffect(() => {
    if (!sceneShown) return;
    try {
      localStorage.setItem(sceneKey, "1");
    } catch {
      /* noop */
    }
  }, [sceneShown, sceneKey]);

  // 环境音生命周期
  useEffect(() => {
    if (!ambientOn || ambient === "silence") {
      ambientRef.current?.stop();
      ambientRef.current = null;
      return;
    }
    const h = createAmbient(ambient);
    h.start();
    ambientRef.current = h;
    return () => {
      h.stop();
    };
  }, [ambient, ambientOn]);

  // 离开页面 / 卸载时关掉 ambient
  useEffect(() => {
    return () => {
      ambientRef.current?.stop();
      ambientRef.current = null;
    };
  }, []);

  // Esc 退出沉浸
  useEffect(() => {
    if (!immersive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setImmersive(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [immersive]);

  // 加载系统可用的中文 voice,挑一个厚重自然的男声
  // Chrome 的 voiceschanged 经常不点火,所以三管齐下:
  // 1) 初次调用;2) 监听 voiceschanged;3) 短轮询兑底(最多 5s)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const update = () => {
      const voices = window.speechSynthesis.getVoices();
      const v = pickChineseMaleVoice(voices);
      setTtsVoice(v);
      if (v) console.info("[TTS] 选中 voice:", v.name, "(", v.lang, ")");
      else console.warn("[TTS] 系统里没找到中文 voice");
    };
    update();
    let polls = 0;
    const interval = setInterval(() => {
      polls++;
      update();
      if (polls >= 10) clearInterval(interval);
    }, 500);
    window.speechSynthesis.addEventListener("voiceschanged", update);
    return () => {
      clearInterval(interval);
      window.speechSynthesis.removeEventListener("voiceschanged", update);
    };
  }, []);

  // 卸载 / 离开页面时关闭 TTS,避免后台继续出声
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // 滚到底
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isStreaming]);

  // 每次 messages 变更 → 同步到 localStorage(跳过欢迎语之外的初始化态)
  useEffect(() => {
    if (!hydrated || messages.length === 0) return;
    // 截掉过长的历史
    const trimmed =
      messages.length > MAX_TURNS * 2 + 1
        ? messages.slice(-1 * (MAX_TURNS * 2 + 1))
        : messages;
    setHistory({ messages: trimmed, updatedAt: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, hydrated]);

  async function sendMessage() {
    const text = input.trim();
    if (!text || isStreaming || nativeVoiceActive.current) return;
    setError(null);

    const userMsg: ChatMessage = { role: "user", content: text };
    const next: ChatMessage[] = [...messages, userMsg];
    setMessages(next);
    setInput("");
    setIsStreaming(true);
    markAsked(philosopher.id);

    try {
      const res = await apiFetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          philosopherId: philosopher.id,
          messages: next.slice(1),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `请求失败 (${res.status})`);
      }
      if (!res.body) throw new Error("没有可读取的响应流");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      setMessages((cur) => [...cur, { role: "assistant", content: "" }]);
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        assistantText += chunk;
        setMessages((cur) => {
          const copy = [...cur];
          copy[copy.length - 1] = { role: "assistant", content: assistantText };
          return copy;
        });
      }
      // 流式生成完成 → 自动朗读最新一条 assistant 气泡
      // (延迟 150ms 让最后一段气泡先渲染完;用 messagesRef 拿到刚刚生成的下标)
      if (assistantText && assistantText.trim() && autoVoiceRef.current) {
        setTimeout(() => {
          if(!nativeMounted.current)return;
          const arr = messagesRef.current;
          const i = arr.length - 1;
          const last = arr[i];
          if (last && last.role === "assistant" && autoVoiceRef.current) {
            ttsSpeak(last.content, i);
          }
        }, 150);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "未知错误";
      setError(message);
      setMessages((cur) => [
        ...cur,
        { role: "assistant", content: `(系统提示:${message})` },
      ]);
    } finally {
      setIsStreaming(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  function clear() {
    if (!confirm("清空与" + philosopher.name + "的对话历史?")) return;
    const greeting: ChatMessage = {
      role: "assistant",
      content: `我是${philosopher.name}。${philosopher.tagline}\n\n${philosopher.shortBio}\n\n在我这里,对话可以这样开始——你最近在想什么?`,
    };
    setMessages([greeting]);
    setHistory({ messages: [greeting], updatedAt: Date.now() });
  }

  /** 浏览器内置 TTS — fallback,只在云端失败时使用 */
  function browserTtsSpeak(text: string, idx?: number) {
    if (typeof window === "undefined") return;
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "zh-CN";
    if (ttsVoice) {
      u.voice = ttsVoice;
      if (isMaleVoiceName(ttsVoice.name)) {
        u.pitch = 0.85;
        u.rate = 0.92;
      } else {
        u.pitch = 0.7;
        u.rate = 0.88;
      }
    } else {
      u.pitch = 0.65;
      u.rate = 0.85;
    }
    const isCurrent = () => utteranceRef.current === u;
    u.onstart = () => {
      if (isCurrent()) setTtsSpeakingIdx(idx ?? null);
    };
    u.onend = () => {
      if (isCurrent()) setTtsSpeakingIdx(null);
    };
    u.onerror = () => {
      if (isCurrent()) setTtsSpeakingIdx(null);
    };
    utteranceRef.current = u;
    window.speechSynthesis.speak(u);
  }

  /**
   * 云端朗读(火山方舟)—— 优先走这个。
   * 1. POST /api/tts → 拿 audio/mpeg
   * 2. 创建 Blob URL,赋值给 <audio> 元素
   * 3. play() 后设 ttsSpeakingIdx
   * 4. 任意环节失败 → fallback 到 browserTtsSpeak
   */
  async function ttsSpeak(text: string, idx?: number) {
    if (typeof window === "undefined") return;
    if(isNative()){
      const generation=++ttsGeneration.current;setTtsError(null);setTtsSpeakingIdx(idx??null);
      try{await cabin.speak({text:stripMarkdownEmphasis(text),rate:.96});}
      catch(e){if(ttsGeneration.current===generation&&nativeMounted.current)setTtsError(e instanceof Error?e.message:"中文朗读失败，请检查手机语音引擎。");}
      finally{if(ttsGeneration.current===generation&&nativeMounted.current)setTtsSpeakingIdx(null);}return;
    }
    // 先停掉云端 audio 与浏览器内 fallback(避免双声重叠)
    if (audioRef.current) {
      audioRef.current.pause();
      URL.revokeObjectURL(audioRef.current.src);
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      if (!res.ok) {
        // 503=未配置凭证 / 502=调用出错 / 504=超时 —— 全部 fallback
        const err = await res.json().catch(() => ({}));
        console.warn(
          `[TTS] 云端 ${res.status},fallback 到浏览器:`,
          err?.error || "",
          err?.detail || ""
        );
        browserTtsSpeak(text, idx);
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          URL.revokeObjectURL(url);
          setTtsSpeakingIdx(null);
        }
      };
      audio.onerror = () => {
        console.warn("[TTS] audio 播放失败,fallback 到浏览器");
        if (audioRef.current === audio) {
          audioRef.current = null;
          URL.revokeObjectURL(url);
        }
        browserTtsSpeak(text, idx);
      };

      setTtsSpeakingIdx(idx ?? null);
      try {
        await audio.play();
      } catch (e) {
        console.error("[TTS] audio.play() 失败:", e);
        browserTtsSpeak(text, idx);
      }
    } catch (e) {
      console.error("[TTS] fetch /api/tts 失败:", e);
      browserTtsSpeak(text, idx);
    }
  }

  function ttsStop() {
    ttsGeneration.current++;
    if(isNative())void cabin.stopSpeech().catch(()=>{});
    // 同时停掉云端 audio 和浏览器 TTS
    if (audioRef.current) {
      audioRef.current.pause();
      URL.revokeObjectURL(audioRef.current.src);
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setTtsSpeakingIdx(null);
  }

  // 云端按钮上显示的 voice 名(明示是云端不是浏览器)
  const voiceName = "手机系统语音";

  /**
   * Edge / Safari / 360 等:浏览器内置 Web Speech API(实时逐字,Windows 上 Edge
   * 走本地识别引擎、不依赖网络)
   */
  function startSpeechRecognition() {
    const SR =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SR) {
      setSttError("当前浏览器不支持语音识别 API");
      setTimeout(() => setSttError(null), 4000);
      return;
    }
    sttBaseRef.current = input;
    const rec = new SR();
    rec.lang = "zh-CN";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (event: any) => {
      let finals = "";
      let lastInterim = "";
      for (let i = 0; i < event.results.length; i++) {
        const r = event.results[i];
        const text = (r[0]?.transcript || "").trim();
        if (!text) continue;
        if (r.isFinal) {
          finals +=
            finals && !finals.endsWith(" ") && !text.startsWith(" ")
              ? " "
              : "";
          finals += text;
        } else {
          lastInterim = text;
        }
      }
      let result = sttBaseRef.current;
      if (finals) {
        result +=
          result && !result.endsWith(" ") && !finals.startsWith(" ")
            ? " "
            : "";
        result += finals;
      }
      if (lastInterim) {
        result +=
          result && !result.endsWith(" ") && !lastInterim.startsWith(" ")
            ? " "
            : "";
        result += lastInterim;
      }
      setInput(result);
    };

    rec.onerror = (event: any) => {
      console.warn("[STT] error:", event.error);
      if (event.error === "network") {
        setSttError(
          "Chrome 语音识别需访问 Google,在国内不可用 —— 请换 Edge 浏览器试试"
        );
      } else if (
        event.error === "not-allowed" ||
        event.error === "service-not-allowed"
      ) {
        setSttError("麦克风权限被拒绝,请在浏览器设置里允许");
      } else if (event.error === "no-speech") {
        // 没说话,不算严重错误,不提示
      } else {
        setSttError("语音识别出错:" + (event.error || "unknown"));
      }
      setIsListening(false);
      setSttPhase("idle");
      if (event.error !== "no-speech") {
        setTimeout(() => setSttError(null), 5000);
      }
    };

    rec.onend = () => {
      setIsListening(false);
      setSttPhase("idle");
      speechRecognitionRef.current = null;
    };

    try {
      rec.start();
      speechRecognitionRef.current = rec;
      setSttPhase("listening");
      setIsListening(true);
    } catch (e) {
      console.error("[STT] start failed:", e);
    }
  }

  /** Chrome / Brave / Opera 等:MediaRecorder 录音 → 上传 /api/stt(硅基流动 SenseVoiceSmall) */
  async function startCloudSTT() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setSttError("当前环境不支持麦克风访问");
      setTimeout(() => setSttError(null), 4000);
      return;
    }
    sttBaseRef.current = input;

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      console.warn("[STT cloud] getUserMedia failed:", e);
      if (e instanceof Error && e.name === "NotAllowedError") {
        setSttError("请允许浏览器麦克风权限");
      } else {
        setSttError("麦克风启动失败");
      }
      setTimeout(() => setSttError(null), 5000);
      return;
    }
    mediaStreamRef.current = stream;

    // 选用浏览器支持的 mime(webm / opus 在 Chrome / Edge 都行)
    const mime = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
      ? "audio/webm;codecs=opus"
      : MediaRecorder.isTypeSupported("audio/webm")
      ? "audio/webm"
      : "";

    const recorder = new MediaRecorder(stream, mime ? { mimeType: mime } : {});
    mediaChunksRef.current = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) mediaChunksRef.current.push(e.data);
    };

    recorder.onstop = async () => {
      // 停流,上传,识别
      stream.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;

      setSttPhase("processing");
      const blob = new Blob(mediaChunksRef.current, {
        type: mime || "audio/webm",
      });
      mediaChunksRef.current = [];

      if (blob.size < 500) {
        // 录音太短,可能用户没说话
        setSttError("没听清楚,再试一次");
        setIsListening(false);
        setSttPhase("idle");
        setTimeout(() => setSttError(null), 4000);
        return;
      }

      try {
        const form = new FormData();
        form.append("file", blob, "recording.webm");
        const res = await fetch("/api/stt", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (!res.ok) {
          setSttError(
            "云端识别失败:" + (data.detail?.slice(0, 80) || data.error || "")
          );
        } else if (data.text && data.text.trim()) {
          const recognized = data.text.trim();
          const sep =
            sttBaseRef.current &&
            !sttBaseRef.current.endsWith(" ") &&
            !recognized.startsWith(" ")
              ? " "
              : "";
          setInput((prev) => {
            // 取最新值(用户可能已开始编辑),在后面追加识别结果
            const base = prev;
            const separator =
              base && !base.endsWith(" ") && !recognized.startsWith(" ")
                ? " "
                : "";
            return base + separator + recognized;
          });
        } else {
          setSttError("没听清楚,再说一遍试试");
        }
      } catch (e) {
        console.error("[STT cloud] fetch failed:", e);
        setSttError("云端识别请求失败");
      } finally {
        setIsListening(false);
        setSttPhase("idle");
        setTimeout(() => setSttError(null), 5000);
      }
    };

    try {
      recorder.start();
      mediaRecorderRef.current = recorder;
      setSttPhase("listening");
      setIsListening(true);
    } catch (e) {
      console.error("[STT cloud] start failed:", e);
      stream.getTracks().forEach((t) => t.stop());
      setSttError("录音启动失败");
      setTimeout(() => setSttError(null), 4000);
    }
  }

  function stopCloudSTT() {
    const r = mediaRecorderRef.current;
    if (r && r.state !== "inactive") {
      r.stop();
      // onstop 会处理上传
    }
  }

  /** 总入口:点击麦克风按钮 */
  async function toggleListening() {
    if(isNative()){
      if(nativeVoiceActive.current){
        if(nativeStopping.current)return;
        nativeStopping.current=true;setSttPhase("processing");setSttHint("正在整理识别文字…");
        if(sttPhase==="listening")void cabin.stopRecognition().catch(()=>{});else void cabin.cancelRecognition().catch(()=>{});
        return;
      }
      nativeVoiceActive.current=true;nativeStopping.current=false;setSttPhase("processing");setSttHint("正在准备离线语音…");setSttPreview("");setSttError(null);ttsStop();
      try{const r=await cabin.recognize();if(!nativeMounted.current)return;if(r.text.trim())setInput(prev=>prev+(prev?" ":"")+r.text.trim());else if(!nativeStopping.current)setSttError("没有识别到清晰语音，请靠近麦克风再试。");}
      catch(e){if(nativeMounted.current)setSttError(e instanceof Error?e.message:"离线语音识别失败。");}
      finally{nativeVoiceActive.current=false;nativeStopping.current=false;if(nativeMounted.current){setSttPhase("idle");setSttHint("");setSttPreview("");}}
      return;
    }
    if (sttPhase === "listening") {
      if (isChromeBrowser) stopCloudSTT();
      else speechRecognitionRef.current?.stop();
      return;
    }
    if (sttPhase === "processing") {
      // 上传 + 识别中,无法中断
      return;
    }
    if (isChromeBrowser) startCloudSTT();
    else startSpeechRecognition();
  }

  // 卸载时停掉语音识别 + MediaRecorder + 关闭麦克风流
  useEffect(() => {
    return () => {
      try {
        speechRecognitionRef.current?.stop();
      } catch {
        /* noop */
      }
      try {
        if (
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== "inactive"
        ) {
          mediaRecorderRef.current.stop();
        }
      } catch {
        /* noop */
      }
      try {
        mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      } catch {
        /* noop */
      }
    };
  }, []);

  return (
    <div
      className={
        immersive
          ? "chat-shell immersive-chat fixed inset-0 z-40 flex flex-col bg-[#13110F] text-[#EFE6D2]"
          : "chat-shell flex h-full flex-col border border-ink/10 bg-paper-2/60"
      }
    >
      {/* 顶部栏 */}
      <div
        className={
          immersive
            ? "chat-toolbar flex items-center justify-between border-b border-[#5E5028]/30 px-6 py-3"
            : "chat-toolbar flex items-center justify-between border-b border-ink/10 px-5 py-3"
        }
      >
        <div className="flex items-center gap-3">
          <div className={immersive ? "animate-breathe" : ""}>
            <PhilosopherAvatar p={philosopher} size="sm" />
          </div>
          <div>
            <div
              className={
                immersive
                  ? "font-serif text-base text-[#EFE6D2]"
                  : "font-serif text-base text-ink"
              }
            >
              与 {philosopher.name} 对话
            </div>
            <div
              className={
                immersive ? "text-xs text-[#B5A98A]" : "text-xs text-ink-mute"
              }
            >
              {philosopher.school}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline-flex items-center gap-1 text-xs opacity-70">
            <Sparkles className="h-3.5 w-3.5" /> 流式生成
          </span>

          {/* 环境音切换(沉浸模式下显示) */}
          {immersive && (
            <div className="ambient-controls flex items-center gap-1 rounded-full border border-[#5E5028]/40 bg-black/30 px-2 py-1">
              {(
                [
                  { id: "music", icon: Coffee },
                  { id: "bgm", icon: Music2 },
                  { id: "rain", icon: CloudRain },
                  { id: "wind", icon: Wind },
                  { id: "incense", icon: AudioWaveform },
                  { id: "silence", icon: Moon },
                ] as { id: AmbientId; icon: any }[]
              ).map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setAmbient(id);
                    if (id !== "silence") setAmbientOn(true);
                    else setAmbientOn(false);
                  }}
                  aria-label={AMBIENT_LABEL[id]}
                  title={AMBIENT_LABEL[id]}
                  className={
                    "inline-flex h-6 w-6 items-center justify-center rounded-full transition-colors " +
                    (ambient === id
                      ? "bg-[#B8924B] text-[#13110F]"
                      : "text-[#B5A98A] hover:bg-white/10")
                  }
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAmbientOn((v) => !v)}
                className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#B5A98A] hover:bg-white/10"
                aria-label={ambientOn ? "静音" : "开启环境音"}
                title={ambientOn ? "静音" : "开启环境音"}
              >
                {ambientOn ? (
                  <Volume2 className="h-3.5 w-3.5" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}

          <button type="button" onClick={toggleAutoVoice} aria-label={autoVoice?"关闭自动朗读":"开启自动朗读"} title={autoVoice?"自动朗读已开启":"自动朗读已关闭"} className={"inline-flex h-10 w-10 items-center justify-center rounded-md border border-ink/15 "+(autoVoice?"text-vermilion":"text-ink-mute")}>{autoVoice?<Volume2 className="h-4 w-4"/>:<VolumeX className="h-4 w-4"/>}</button>
          <button
            onClick={clear}
            aria-label="清空对话"
            className={
              immersive
                ? "inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#5E5028]/40 text-[#B5A98A] hover:text-[#B8924B]"
                : "inline-flex h-7 w-7 items-center justify-center rounded-md border border-ink/15 bg-paper text-ink-mute hover:text-vermilion"
            }
            title="清空对话历史"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => setImmersive((v) => !v)}
            aria-label={immersive ? "退出沉浸" : "进入沉浸对话"}
            className={
              immersive
                ? "inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#B8924B]/60 bg-[#B8924B]/10 text-[#B8924B] hover:bg-[#B8924B]/20"
                : "inline-flex h-7 w-7 items-center justify-center rounded-md border border-ink/15 bg-paper text-ink-mute hover:text-vermilion"
            }
            title={immersive ? "退出沉浸" : "沉浸对话"}
          >
            {immersive ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {ttsError&&<div role="alert" className="px-3 py-2 text-xs text-vermilion bg-paper">{ttsError}<button className="ml-3 underline" onClick={()=>setTtsError(null)}>关闭</button></div>}
      {/* 对话流 */}
      <div
        ref={scrollRef}
        className={
          immersive
            ? "chat-messages flex-1 overflow-y-auto px-6 sm:px-12 py-8 space-y-4 scroll-thin"
            : "chat-messages flex-1 overflow-y-auto px-5 py-5 space-y-4 scroll-thin"
        }
      >
        {messages.map((m, i) => {
          // 流式打字中:永远是最后一条 assistant
          const typing =
            isStreaming &&
            m.role === "assistant" &&
            i === messages.length - 1;
          return (
            <Bubble
              key={i}
              role={m.role}
              philosopher={philosopher}
              content={stripMarkdownEmphasis(m.content)}
              immersive={immersive}
              isTyping={typing}
              index={i}
              ttsSpeak={ttsSpeak}
              ttsStop={ttsStop}
              ttsSpeakingIdx={ttsSpeakingIdx}
              voiceName={voiceName}
            />
          );
        })}
        {isStreaming && (
          <div
            className={
              immersive
                ? "flex items-center gap-2 text-xs text-[#B5A98A]"
                : "flex items-center gap-2 text-xs text-ink-mute"
            }
          >
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> {philosopher.name} 正在思考…
          </div>
        )}
        {error && (
          <div className="rounded-md bg-vermilion/10 px-3 py-2 text-xs text-vermilion">
            {error}
          </div>
        )}
      </div>

      {/* 输入区 */}
      <div
        className={
          immersive
            ? "chat-composer border-t border-[#5E5028]/30 px-6 sm:px-12 py-4 bg-black/40"
            : "chat-composer border-t border-ink/10 px-4 py-3"
        }
      >
        {sttPhase!=="idle"&&<div className="voice-preview" role="status"><div>{sttHint||"正在识别语音…"}</div>{sttPreview&&<p>{sttPreview}</p>}</div>}
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={`对${philosopher.name}说一句吧…`}
            rows={2}
            className={
              immersive
                ? "min-w-0 flex-1 resize-none rounded-lg border border-[#5E5028]/40 bg-black/40 px-3 py-2 text-sm leading-relaxed text-[#EFE6D2] placeholder:text-[#7A6E55] focus:border-[#B8924B] focus:outline-none"
                : "min-w-0 flex-1 resize-none rounded-lg border-2 border-ink/25 bg-paper px-3 py-2 text-sm leading-relaxed focus:border-vermilion focus:outline-none placeholder:text-ink-mute"
            }
            style={immersive ? { caretColor: "#B8924B" } : { color: "#0E0B07", caretColor: "#B14A3B" }}
          />
          {/* 语音输入按钮(Edge 走浏览器本地识别;Chrome 走 MediaRecorder + 云端) */}
          <button
            type="button"
            onClick={toggleListening}
            disabled={isStreaming}
            aria-label={
              sttPhase === "listening"
                ? "停止语音输入"
                : sttPhase === "processing"
                ? "取消语音准备"
                : "开始语音输入"
            }
            title={
              sttPhase === "listening"
                ? "点击停止"
                : sttPhase === "processing"
                ? "正在准备或整理离线语音"
                : "点击开始语音输入(需允许麦克风权限)"
            }
            className={
              immersive
                ? "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#5E5028]/40 disabled:opacity-40 transition-colors " +
                  (sttPhase === "listening"
                    ? "text-[#B8924B] bg-[#B8924B]/15 animate-pulse"
                    : sttPhase === "processing"
                    ? "text-[#B5A98A] bg-white/5"
                    : "text-[#B5A98A] hover:text-[#B8924B] hover:bg-white/10")
                : "inline-flex h-10 w-10 items-center justify-center rounded-lg border border-ink/15 bg-paper disabled:opacity-40 transition-colors " +
                  (sttPhase === "listening"
                    ? "text-vermilion border-vermilion/40 bg-vermilion/10 animate-pulse"
                    : sttPhase === "processing"
                    ? "text-ink-mute border-ink/30 bg-paper-2"
                    : "text-ink-mute hover:text-vermilion")
            }
          >
            {sttPhase === "processing" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : sttPhase === "listening" ? (
              <MicOff className="h-4 w-4" />
            ) : (
              <Mic className="h-4 w-4" />
            )}
          </button>
          <button
            onClick={sendMessage}
            disabled={isStreaming || sttPhase!=="idle" || !input.trim()}
            className={
              immersive
                ? "inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#B8924B] text-[#13110F] disabled:opacity-40 hover:bg-[#B8924B]/90 transition-colors"
                : "inline-flex h-10 w-10 items-center justify-center rounded-lg bg-vermilion text-paper disabled:opacity-40 hover:bg-vermilion/90 transition-colors"
            }
            aria-label="发送"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        {/* STT 错误提示(例如 Chrome 在国内访问不了 Google 云端语音识别) */}
        {sttError && (
          <p
            role="alert"
            className={
              immersive
                ? "mt-2 text-center text-[11px] text-[#E89A8A]"
                : "mt-2 text-center text-[11px] text-vermilion/80"
            }
          >
            {sttError}
          </p>
        )}
        {immersive && (
          <p className="mt-2 text-center text-[10px] tracking-[0.3em] text-[#7A6E55]">
            按 Esc 或右上角 ⤢ 退出沉浸
          </p>
        )}
      </div>

      {/* 沉浸专属样式 —— 内联到这里,避免污染 globals.css */}
      <style jsx>{`
        @keyframes breathe {
          0%,
          100% {
            transform: scale(1);
            filter: drop-shadow(0 0 0 rgba(184, 146, 75, 0));
          }
          50% {
            transform: scale(1.05);
            filter: drop-shadow(0 0 8px rgba(184, 146, 75, 0.35));
          }
        }
        .animate-breathe {
          animation: breathe 4s ease-in-out infinite;
        }
        /* Bubble 头像在打字中:快一点的呼吸 + 朱砂光圈 */
        .talking > div:first-child {
          animation: bubbleTalk 1.2s ease-in-out infinite;
          transform-origin: center;
        }
        @keyframes bubbleTalk {
          0%,
          100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.12);
          }
        }
        /* 气泡里的 3 点跳动 */
        .dot {
          display: inline-block;
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: currentColor;
          animation: dotBounce 1.2s ease-in-out infinite;
        }
        .dot:nth-child(2) {
          animation-delay: 0.15s;
        }
        .dot:nth-child(3) {
          animation-delay: 0.3s;
        }
        @keyframes dotBounce {
          0%,
          60%,
          100% {
            transform: translateY(0);
            opacity: 0.4;
          }
          30% {
            transform: translateY(-3px);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}

function Bubble({
  role,
  philosopher,
  content,
  immersive = false,
  isTyping = false,
  index,
  ttsSpeak,
  ttsStop,
  ttsSpeakingIdx,
  voiceName,
}: {
  role: "user" | "assistant" | "system";
  philosopher: Philosopher;
  content: string;
  immersive?: boolean;
  /** AI 正在流式打字本条消息中 —— 头像呼吸 + 3 点跳动 */
  isTyping?: boolean;
  /** 这条消息在 messages 数组里的下标(给朗读按钮用来定位) */
  index?: number;
  ttsSpeak?: (text: string, idx: number) => void;
  ttsStop?: () => void;
  ttsSpeakingIdx?: number | null;
  /** 当前选中的 TTS voice 名(从父组件传下来) */
  voiceName?: string;
}) {
  // 「场景」系统消息(剧本开场)单独样式
  if (role === "system" && content.startsWith("【场景】")) {
    return (
      <div
        className={
          immersive
            ? "mx-auto my-2 max-w-md rounded-md border border-[#B8924B]/40 bg-black/30 px-5 py-4 text-center text-sm italic leading-relaxed text-[#B5A98A] animate-fade-in"
            : "mx-auto my-2 max-w-md rounded-md border border-vermilion/30 bg-paper-2 px-5 py-4 text-center text-sm italic leading-relaxed text-ink-soft"
        }
      >
        {immersive && (
          <p className="mb-2 text-[10px] tracking-[0.5em] text-[#B8924B]">
            场 · 景
          </p>
        )}
        {!immersive && (
          <p className="mb-2 text-[10px] tracking-[0.5em] text-vermilion/70">
            场 · 景
          </p>
        )}
        {renderWithEmphasis(
          content.replace(/^【场景】/, ""),
          immersive
            ? "bg-[#B8924B]/20 text-[#EFE6D2] ring-[#B8924B]/40"
            : "bg-vermilion/10 text-vermilion ring-vermilion/30"
        )}
      </div>
    );
  }
  if (role === "user") {
    return (
      <div className="flex justify-end">
        <div
          className={
            immersive
              ? "max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-[#5E5028]/80 px-4 py-2.5 text-sm leading-relaxed text-[#EFE6D2]"
              : "max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-ink px-4 py-2.5 text-sm leading-relaxed text-paper"
          }
        >
          {renderWithEmphasis(
            content,
            immersive
              ? "bg-black/30 text-[#EFE6D2] ring-[#B8924B]/50"
              : "bg-paper text-vermilion ring-vermilion/40"
          ) || " "}
        </div>
      </div>
    );
  }
  if (role === "assistant" && content.startsWith("(系统提示:")) {
    // 学者风错误提示
    return <ScholarError philosopher={philosopher} raw={content} />;
  }
  return (
    <div className="group flex items-start gap-2">
      <div className={"mt-0.5 relative " + (isTyping ? "talking" : "")}>
        {/* 头像外的朱砂光环(只在打字时显示) */}
        {isTyping && (
          <span
            aria-hidden
            className={
              "pointer-events-none absolute -inset-1 rounded-full " +
              (immersive
                ? "bg-[#B8924B]/25 animate-ping"
                : "bg-vermilion/20 animate-ping")
            }
          />
        )}
        <div className="relative">
          <PhilosopherAvatar p={philosopher} size="xs" />
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div
          className={
            immersive
              ? "relative max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-[#5E5028]/40 bg-black/40 px-4 py-2.5 pr-10 text-sm leading-relaxed text-[#EFE6D2]"
              : "relative max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-ink/10 bg-paper px-4 py-2.5 pr-10 text-sm leading-relaxed text-ink-soft"
          }
        >
          {renderWithEmphasis(
            content,
            immersive ? EMPHASIS_IMMERSIVE : EMPHASIS_DEFAULT
          ) || " "}
          {/* 打字中显示 3 个跳动的点(只对空内容) */}
          {isTyping && !content && (
            <span
              aria-hidden
              className={
                "ml-1 inline-flex items-center gap-0.5 align-middle " +
                (immersive ? "text-[#B8924B]" : "text-vermilion")
              }
            >
              <span className="dot" />
              <span className="dot" />
              <span className="dot" />
            </span>
          )}
          <CopyButton text={content} />
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          {!isTyping && ttsSpeak && ttsStop && index !== undefined && (
            <VoicePlayButton
              text={content}
              index={index}
              isThisSpeaking={ttsSpeakingIdx === index}
              onPlay={ttsSpeak}
              onStop={ttsStop}
              immersive={immersive}
              voiceName={voiceName}
            />
          )}
          <SaveToCardsButton text={content} philosopher={philosopher} />
        </div>
      </div>
    </div>
  );
}

/** 收藏按钮:AI 回答气泡下,hover 才浮现,已收藏则常显 */
function SaveToCardsButton({
  text,
  philosopher,
}: {
  text: string;
  philosopher: Philosopher;
}) {
  const [saved, setSaved] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const isSaved = useIsCardSaved(text, philosopher.id);
  const save = useSaveKnowledgeCard();
  // hydrated 防止 SSR/CSR mismatch(useIsCardSaved 读 localStorage)
  useEffect(() => setHydrated(true), []);
  useEffect(() => {
    setSaved(isSaved);
  }, [isSaved]);

  if (!hydrated || !text || text.trim().length === 0) return null;

  function onClick() {
    if (saved) return;
    save({
      text,
      philosopherId: philosopher.id,
      philosopherName: philosopher.name,
    });
    setSaved(true);
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saved}
      className={`mt-1.5 inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] tracking-[0.3em] transition-all ${
        saved
          ? "bg-vermilion/10 text-vermilion opacity-100"
          : "text-ink-mute opacity-100 group-hover:opacity-100 hover:bg-ink/5 hover:text-ink"
      }`}
      aria-label={saved ? "已收藏到知识卡片" : "收藏到知识卡片"}
      title={saved ? "已收藏到知识卡片 · 在「我的」页查看" : "收藏为知识卡片"}
    >
      {saved ? <BookmarkCheck className="h-3 w-3 fill-current" /> : <Bookmark className="h-3 w-3" />}
      {saved ? "已收藏" : "收藏"}
    </button>
  );
}

/** 单条气泡的朗读/停止按钮(放在「收藏」按钮旁,样式与收藏一致) */
function VoicePlayButton({
  text,
  index,
  isThisSpeaking,
  onPlay,
  onStop,
  immersive,
  voiceName,
}: {
  text: string;
  index: number;
  isThisSpeaking: boolean;
  onPlay: (text: string, index: number) => void;
  onStop: () => void;
  immersive?: boolean;
  voiceName?: string;
}) {
  if (!text || !text.trim()) return null;
  const tip = voiceName
    ? isThisSpeaking
      ? `停止朗读 · 当前 voice: ${voiceName}`
      : `朗读 · 当前 voice: ${voiceName}`
    : isThisSpeaking
    ? "停止朗读"
    : "朗读";
  return (
    <button
      type="button"
      onClick={() => {
        if (isThisSpeaking) onStop();
        else onPlay(text, index);
      }}
      aria-label={isThisSpeaking ? "停止朗读" : "朗读"}
      title={tip}
      className={`mt-1.5 inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10px] tracking-[0.3em] transition-all ${
        isThisSpeaking
          ? immersive
            ? "bg-[#B8924B]/20 text-[#B8924B] opacity-100"
            : "bg-vermilion/10 text-vermilion opacity-100"
          : "text-ink-mute opacity-100 group-hover:opacity-100 hover:bg-ink/5 hover:text-ink"
      }`}
    >
      {isThisSpeaking ? (
        <VolumeX className="h-3 w-3" />
      ) : (
        <Volume2 className="h-3 w-3" />
      )}
      {isThisSpeaking ? "停止" : "朗读"}
    </button>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  if (!text || text.trim().length === 0) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* noop */
        }
      }}
      aria-label="复制回复"
      className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-md text-ink-mute opacity-100 transition-opacity hover:bg-paper-2 hover:text-vermilion group-hover:opacity-100"
      style={{ color: copied ? "#B14A3B" : "#7A6950" }}
      title="复制"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function ScholarError({
  philosopher,
  raw,
}: {
  philosopher: Philosopher;
  raw: string;
}) {
  const inner = raw.replace(/^\(系统提示:\s*/, "").replace(/\)$/, "");
  const isAuth = /401|api.?key|unauthorized|鉴权|Authentication/i.test(inner);
  const isNetwork = /timeout|ENOTFOUND|EHOSTUNREACH|fetch failed|网络/i.test(
    inner
  );
  const headline = isAuth
    ? `${philosopher.name}似乎没听清你的话——可能是 API 失效。`
    : isNetwork
    ? `${philosopher.name}的思绪飘出了窗外——是网络问题。`
    : `${philosopher.name}在沉思中遇到了岔路。`;
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5">
        <PhilosopherAvatar p={philosopher} size="xs" />
      </div>
      <div className="max-w-[85%] rounded-2xl rounded-tl-sm border border-vermilion/40 bg-vermilion/5 px-4 py-3 text-sm leading-relaxed">
        <p className="font-serif text-vermilion">{headline}</p>
        <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-ink-soft">
          {inner}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {isAuth ? (
            <Link
              href="/settings"
              className="inline-flex items-center gap-1 rounded-sm border border-ink/20 bg-paper px-3 py-1 text-xs text-ink hover:bg-paper-2"
            >
              <SettingsIcon className="h-3.5 w-3.5" /> 去设置
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => location.reload()}
              className="inline-flex items-center gap-1 rounded-sm border border-ink/20 bg-paper px-3 py-1 text-xs text-ink hover:bg-paper-2"
            >
              <RotateCcw className="h-3.5 w-3.5" /> 换一个试试
            </button>
          )}
          <Link
            href={`/philosophers/${philosopher.id}`}
            className="inline-flex items-center gap-1 rounded-sm border border-ink/20 bg-paper px-3 py-1 text-xs text-ink hover:bg-paper-2"
          >
            看看 {philosopher.name} 的简介
          </Link>
        </div>
      </div>
    </div>
  );
}