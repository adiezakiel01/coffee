import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        base: "#2b2420",
        card: {
          DEFAULT: "#f0e6da",
          title: "#3d2a1f",
          muted: "#6b5d50",
          faint: "#a89888",
        },
        accent: {
          DEFAULT: "#c89666",
          strong: "#8a5324",
          roast: "#8b5a2b",
        },
        sidebar: {
          start: "#332a24",
          end: "#3a2f28",
        },
        ink: {
          DEFAULT: "#f5efe6",
          muted: "#a89888",
        },
        "card-ink": "#3d2a1f",
        "card-ink-muted": "#6b5d50",
      },
      fontFamily: {
        sans: ["var(--font-sora)", "sans-serif"],
        display: ["var(--font-fraunces)", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
