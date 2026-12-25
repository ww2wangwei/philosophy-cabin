const NextResponse={json:(value:unknown,init?:ResponseInit)=>new Response(JSON.stringify(value),{...init,headers:{"Content-Type":"application/json"}})};
import {
  buildSystemPrompt,
  LIFE_MODE_SYSTEM_PROMPT,
  pickPhilosophersForProblem,
} from "@/data/prompts";
import { getPhilosopherById } from "@/lib/philosophy";
import { philosophers } from "@/data/philosophers";
import { trimHistory, type ChatMessage } from "@/lib/philosophy";
import { resolveMobileConfig } from "@/lib/native-bridge";
import { ThinkFilter, stripThink } from "@/lib/strip-think";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = {
  mode: "philosopher" | "life" | "council";
  philosopherId?: string;
  philosopherIds?: string[]; // council 模式
  userProblem?: string;
  messages: ChatMessage[];
  // council 模式:可选第一轮用户问题
  prompt?: string;
};

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { mode } = body;
  if (
    mode !== "philosopher" &&
    mode !== "life" &&
    mode !== "council"
  ) {
    return NextResponse.json(
      { error: "mode 必须是 'philosopher' / 'life' / 'council'" },
      { status: 400 }
    );
  }

  const cfg = await resolveMobileConfig(req);
  if (!cfg.client || !cfg.apiKey) {
    return NextResponse.json(
      {
        error:
          "未配置 API key。请到「设置」页填写手机端 API Key。",
      },
      { status: 503 }
    );
  }

  // === council: 多人依次发言 ==============================
  if (mode === "council") {
    const ids = (body.philosopherIds ?? [])
      .map((id) => getPhilosopherById(id))
      .filter((p): p is NonNullable<ReturnType<typeof getPhilosopherById>> => !!p)
      .slice(0, 3);
    if (ids.length < 2) {
      return NextResponse.json(
        { error: "至少邀请 2 位哲人上庭(上限 3 位)" },
        { status: 400 }
      );
    }
    const prompt =
      (body.prompt ||
        body.messages?.findLast?.((m) => m.role === "user")?.content ||
        "").trim();
    if (!prompt) {
      return NextResponse.json(
        { error: "缺少用户提问" },
        { status: 400 }
      );
    }

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          // 收集第一轮(立论)的所有发言,第二轮用来让每位「看到」前人说了什么
          const round1: { id: string; name: string; text: string }[] = [];

          // ---- 第一轮:立论 ----
          for (const p of ids) {
            // 头部事件:开始这位
            controller.enqueue(
              encoder.encode(
                `event: start\ndata: ${JSON.stringify({
                  id: p.id,
                  name: p.name,
                  phase: "opening",
                })}\n\n`
              )
            );
            const sys = buildSystemPrompt(p.id) +
              `\n\n[同台设定·立论阶段]你与其他几位哲人同时在场,用户刚提了一个问题。请用你自己的口吻与立场作答,不超过 180 字。尽量不重复别人已经说过的点。这是「立论」,请直接给观点,不要客套。`;
            let collected = "";
            try {
              const stream = await cfg.client!.chat.completions.create({
                model: cfg.model,
                stream: true,
                temperature: 0.8,
                messages: [
                  { role: "system", content: sys },
                  { role: "user", content: prompt },
                ],
              });
              const filter = new ThinkFilter();
              for await (const chunk of stream) {
                const raw = chunk.choices?.[0]?.delta?.content;
                if (!raw) continue;
                const delta = filter.feed(raw);
                if (delta) {
                  collected += delta;
                  controller.enqueue(encoder.encode(delta));
                }
              }
              filter.flush();
            } catch (err) {
              const msg = (err as Error).message || "未知错误";
              controller.enqueue(
                encoder.encode(`\n\n[${p.name} 此刻沉默](${msg})\n\n`)
              );
              collected = `[${p.name} 此刻沉默]`;
            }
            // 段间分隔
            controller.enqueue(encoder.encode(`\n\n`));
            controller.enqueue(
              encoder.encode(
                `event: done\ndata: ${JSON.stringify({
                  id: p.id,
                  phase: "opening",
                })}\n\n`
              )
            );
            round1.push({ id: p.id, name: p.name, text: collected });
          }

          // 至少 2 位时才有辩论价值
          if (round1.length >= 2) {
            controller.enqueue(
              encoder.encode(
                `\n\n---\n\n**【交叉质询】**\n\n`
              )
            );

            // ---- 第二轮:交叉质询 ----
            for (let i = 0; i < ids.length; i++) {
              const p = ids[i];
              // 把上一轮所有人的发言按"我看到 X 说..."拼成 user message
              // 让 ta 看到全部前位发言,做出回应
              const others = round1
                .filter((r) => r.id !== p.id)
                .map(
                  (r, j) =>
                    `[${r.name} 说]\n${r.text.replace(/^\s+|\s+$/g, "")}\n`
                )
                .join("\n---\n\n");

              controller.enqueue(
                encoder.encode(
                  `event: start\ndata: ${JSON.stringify({
                    id: p.id,
                    name: p.name,
                    phase: "rebuttal",
                  })}\n\n`
                )
              );

              const sys =
                buildSystemPrompt(p.id) +
                `\n\n[同台设定·质询阶段]你刚才已经给出了「立论」。现在你看到了其他几位哲人的发言。\n` +
                `请做出**有立场的回应** —— 可以:\n` +
                `  · 直接批评其中某位的观点,指出错在哪\n` +
                `  · 引用某位的某句话,做出呼应或延伸\n` +
                `  · 承认部分同意,但指出边界\n` +
                `  · 反转某位的隐含前提,亮出你的新看法\n` +
                `\n要求:\n` +
                `  · 不要从头再说一遍自己的观点(那是复读机)\n` +
                `  · 必须**点名回应至少一位**其他哲人,用「X 说...我以为不然」或「Y 那句话有意思,不过...」这种结构\n` +
                `  · 不超过 200 字;锋利但不攻击人身\n` +
                `  · 不要 markdown 强调(**粗体**、*斜体*);需要强调请用「『词』」`;

              const user =
                `[用户原问题]\n${prompt}\n\n` +
                `[其他几位哲人的立论]\n${others}` +
                `\n请对他们的发言做出回应。`;

              try {
                const stream = await cfg.client!.chat.completions.create({
                  model: cfg.model,
                  stream: true,
                  temperature: 0.85,
                  messages: [
                    { role: "system", content: sys },
                    { role: "user", content: user },
                  ],
                });
                const filter = new ThinkFilter();
                for await (const chunk of stream) {
                  const raw = chunk.choices?.[0]?.delta?.content;
                  if (!raw) continue;
                  const delta = filter.feed(raw);
                  if (delta) controller.enqueue(encoder.encode(delta));
                }
                filter.flush();
              } catch (err) {
                controller.enqueue(
                  encoder.encode(
                    `\n\n[${p.name} 此刻沉默](${(err as Error).message || "未知错误"})\n\n`
                  )
                );
              }
              controller.enqueue(encoder.encode(`\n\n`));
              controller.enqueue(
                encoder.encode(
                  `event: done\ndata: ${JSON.stringify({
                    id: p.id,
                    phase: "rebuttal",
                  })}\n\n`
                )
              );
            }
          }

          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });
    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
      },
    });
  }

  // === philosopher / life ===================================

  let systemPrompt = "";
  let payload: ChatMessage[] = [];

  if (mode === "philosopher") {
    const id = body.philosopherId;
    if (!id) {
      return NextResponse.json(
        { error: "缺少 philosopherId" },
        { status: 400 }
      );
    }
    const p = getPhilosopherById(id);
    if (!p) {
      return NextResponse.json(
        { error: `未找到哲学家:${id}` },
        { status: 404 }
      );
    }
    systemPrompt = buildSystemPrompt(id);
    systemPrompt += `\n\n[补充知识卡片]以下是这位哲学家的核心资料,请在必要时引用,但请用自己的话重新锻造,不要机械照抄:\n姓名:${p.name}\n时代:${p.era}\n学派:${p.school}\n核心命题:${p.coreIdeas.join("、")}\n主要著作:${p.literature.join("、")}\n经典引言:${p.quotes.join("|")}\n`;
    payload = trimHistory(body.messages || []);
  } else {
    const problem = (
      body.userProblem ||
      body.messages?.findLast?.((m) => m.role === "user")?.content ||
      ""
    ).trim();
    if (!problem) {
      return NextResponse.json(
        { error: "缺少生活难题描述" },
        { status: 400 }
      );
    }
    systemPrompt = LIFE_MODE_SYSTEM_PROMPT;
    const picks = pickPhilosophersForProblem(problem);
    const pickedInfo = picks
      .map((id) => {
        const p = getPhilosopherById(id);
        return p
          ? `${p.name}(${p.nameEn}):核心命题 ${p.coreIdeas.join("、")},名言 ${p.quotes.join("|")}`
          : "";
      })
      .filter(Boolean)
      .join("\n");
    const allNames = philosophers.map((p) => p.name).join("、");
    systemPrompt += `\n\n[当前可选哲学家]:${allNames}\n[根据用户难题预设挑选]:${pickedInfo}\n[用户的难题]:${problem}\n请依据以上背景,综合最多 3 位最相关的哲学家立场作答。`;
    payload =
      body.messages && body.messages.length > 0
        ? trimHistory(body.messages)
        : [{ role: "user", content: problem }];
  }

  try {
    const stream = await cfg.client.chat.completions.create({
      model: cfg.model,
      stream: true,
      temperature: 0.7,
      messages: [{ role: "system", content: systemPrompt }, ...payload],
    });

    const encoder = new TextEncoder();
    const filter = new ThinkFilter();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const raw = chunk.choices?.[0]?.delta?.content;
            if (!raw) continue;
            const delta = filter.feed(raw);
            if (delta) controller.enqueue(encoder.encode(delta));
          }
          filter.flush();
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "调用模型失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}