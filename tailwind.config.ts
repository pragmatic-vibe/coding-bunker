import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: "hsl(var(--primary))",
        muted: "hsl(var(--muted))",
        cyber: {
          cyan: "#4df7ff",
          pink: "#ff3dbf",
          amber: "#ffbd59",
          ink: "#060812",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "'SFMono-Regular'", "Consolas", "monospace"],
      },
      boxShadow: {
        glass: "0 20px 60px -24px rgba(0,0,0,.75), inset 0 1px 0 rgba(255,255,255,.07)",
        neon: "0 0 24px rgba(77,247,255,.18)",
      },
      animation: {
        "pulse-live": "pulse-live 2s ease-in-out infinite",
        scan: "scan 7s linear infinite",
      },
      keyframes: {
        "pulse-live": {
          "0%, 100%": { opacity: "1", boxShadow: "0 0 0 0 rgba(74,222,128,.35)" },
          "50%": { opacity: ".78", boxShadow: "0 0 0 5px rgba(74,222,128,0)" },
        },
        scan: {
          "0%": { transform: "translateY(-120%)" },
          "100%": { transform: "translateY(700%)" },
        },
      },
    },
  },
  plugins: [animate],
};

export default config;
