import { philosophers, type Philosopher } from "@/data/philosophers";

export function getAllPhilosophers(): Philosopher[] {
  return philosophers;
}

export function getPhilosopherById(id: string): Philosopher | undefined {
  return philosophers.find((p) => p.id === id);
}

export function getDefaultPhilosopher(): Philosopher {
  return philosophers[0];
}

export function getNextPhilosopher(id: string): Philosopher | undefined {
  const idx = philosophers.findIndex((p) => p.id === id);
  if (idx === -1) return undefined;
  return philosophers[(idx + 1) % philosophers.length];
}

export function getPrevPhilosopher(id: string): Philosopher | undefined {
  const idx = philosophers.findIndex((p) => p.id === id);
  if (idx === -1) return undefined;
  return philosophers[(idx - 1 + philosophers.length) % philosophers.length];
}

export type ChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export function trimHistory(messages: ChatMessage[], keepTurns = 10): ChatMessage[] {
  // Keep only last `keepTurns` user+assistant pairs + final user message.
  if (messages.length <= keepTurns * 2 + 1) return messages;
  const tail = messages.slice(-1 * (keepTurns * 2 + 1));
  return tail;
}
