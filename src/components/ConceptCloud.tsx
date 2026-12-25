"use client";
import { motion } from "framer-motion";
import type { Concept } from "@/data/philosophers";

export default function ConceptCloud({ concepts }: { concepts: Concept[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {concepts.map((c, i) => (
        <motion.li
          key={c.term}
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: i * 0.05 }}
          className="rounded-xl border border-ink/10 bg-paper-2/60 p-4"
        >
          <div className="font-serif text-lg text-ink font-medium">{c.term}</div>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">{c.definition}</p>
        </motion.li>
      ))}
    </ul>
  );
}
