import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,js,jsx,mdx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F8F4EA",
        "paper-2": "#EFE8D4",
        "paper-warm": "#F4ECD8",
        ink: "#1C1A17",
        "ink-soft": "#5A5045",
        "ink-mute": "#8A7E6E",
        vermilion: "#B14A3B",
        "vermilion-soft": "#D77A6A",
        jade: "#4A7A5C",
        gold: "#B8924B",
        // 文学家身份色:琥珀棕
        amber: "#A06B3B",
        "amber-soft": "#C9956A",
      },
      fontFamily: {
        serif: [
          "var(--serif-cn)",
          "Songti SC",
          "STSong",
          "Songti TC",
          "Noto Serif CJK SC",
          "serif",
        ],
        sans: [
          "var(--sans-cn)",
          "PingFang SC",
          "Microsoft YaHei",
          "Noto Sans CJK SC",
          "sans-serif",
        ],
        display: ["Georgia", "serif"],
      },
      maxWidth: {
        prose: "70ch",
      },
      boxShadow: {
        "ink-soft": "0 1px 0 rgba(28,26,23,.08), 0 8px 24px -16px rgba(28,26,23,.25)",
        "vintage": "0 1px 0 rgba(28,26,23,.06), 0 12px 32px -20px rgba(28,26,23,.35)",
      },
      backgroundImage: {
        "rice-paper":
          "radial-gradient(circle at 25% 30%, rgba(184,146,75,.08) 0, transparent 40%), radial-gradient(circle at 80% 70%, rgba(74,122,92,.07) 0, transparent 45%), linear-gradient(180deg, #F8F4EA 0%, #EFE8D4 100%)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up .6s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
