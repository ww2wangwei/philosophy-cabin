/**
 * 跨 chunk 的 <think>...</think> 块过滤。
 *
 * 模型(尤其是带 reasoning 的,如 MiniMax M3)会跨多个 stream chunk 输出
 * `<think>...思考过程...</think>...真正回复`。简单正则逐 chunk 替换会在
 * `<think>` 还未配对时失败,导致未闭合部分原样泄漏给用户。
 *
 * 这里用一个状态机:
 *   - thinkOpen: 当前是否在 <think> 段内
 *   - buffer:   跨 chunk 缓冲(只为了找 </think> 边界)
 *
 * 返回 next(...args):
 *   - onChunk(delta: string) -> string (剥完的可输出片段)
 *
 * - 处于<think>段外:剥掉完整 <think>...</think> 块后,真文本直发
 * - 进入<think>段:截到 <think> 起点,丢弃前面;持续丢弃到 </think>
 * - 出<think>段:从 </think> 之后开始输出
 */
export class ThinkFilter {
  private mode: "outside" | "inside" = "outside";
  // 当处于 "outside" 时,我们跨 chunk 缓存一小段未匹配文本以处理 <think>
  // 跨 chunk 的极端情况;但实际更常见的 `<think>...` 在单个 chunk 开头就完整,
  // 所以这个 buffer 很小。
  private buf = "";

  /**
   * 处理一个 chunk,返回"可以发给客户端"的纯文本。
   */
  feed(chunk: string): string {
    if (!chunk) return "";
    let out = "";
    let s = this.buf + chunk;
    this.buf = "";
    while (s.length > 0) {
      if (this.mode === "outside") {
        const idx = s.indexOf("<think>");
        if (idx === -1) {
          out += s;
          s = "";
          break;
        }
        // 之前的部分是干净回复
        out += s.slice(0, idx);
        s = s.slice(idx + "<think>".length);
        this.mode = "inside";
        // 继续处理 s(进入 inside 分支)
      } else {
        // inside
        const idx = s.indexOf("</think>");
        if (idx === -1) {
          // 还在<think>里,丢弃这一整段(也可能因 </think> 跨 chunk 而未闭合)
          // 这里保守:不丢弃整个 s,而是只丢弃"长度大于安全阈值之前的部分",
          // 以便应对 </think> 跨 chunk 的极端情况。
          const safe = Math.max(0, s.length - 16);
          // 把末尾 16 字符留作下次缓冲,前面部分丢掉
          s = s.slice(safe);
          this.buf = s;
          s = "";
          break;
        }
        // 找到关闭标签,丢掉从<think>到</think>整段(含关闭标签本身),后续继续 outside
        s = s.slice(idx + "</think>".length);
        this.mode = "outside";
        // 循环继续在 outside 分支处理 s
      }
    }
    return out;
  }

  /**
   * 流结束调用,把残留 buf 当作 inside 段丢弃。
   * 模型通常以 </think> 收尾,真有未闭合的我们认为是不合法输出,一律丢弃。
   */
  flush(): string {
    this.buf = "";
    return "";
  }
}

/**
 * 便利:对完整字符串做一次性剥除(用于整段数据,例如非流式响应)。
 */
const RE_GLOBAL = /<think>[\s\S]*?<\/think>/g;
export function stripThink(text: string): string {
  if (!text) return text;
  return text.replace(RE_GLOBAL, "");
}