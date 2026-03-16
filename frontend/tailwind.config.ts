import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bitcoin: "#f7931a",
        stacks: "#5546ff",
      },
      animation: {
        "score-reveal": "scoreReveal 1.5s ease-out forwards",
        "tier-glow": "tierGlow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        scoreReveal: {
          "0%": { width: "0%" },
          "100%": { width: "var(--score-pct)" },
        },
        tierGlow: {
          "0%": { boxShadow: "0 0 10px currentColor" },
          "100%": { boxShadow: "0 0 30px currentColor, 0 0 60px currentColor" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
