import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    screens: {
      xs: "380px",
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      colors: {
        primary: {
          DEFAULT: "#2563EB",
          light: "#3B82F6",
          dark: "#1D4ED8",
        },
        // ===== 亮色主题 =====
        // 页面主背景
        surface: {
          50:  "#F8FAFC",   // body
          100: "#F1F5F9",   // 次级
          200: "#E2E8F0",   // 边框
          300: "#CBD5E1",   // 边框深
        },
        // 卡片/容器
        card: {
          light: "#FFFFFF",
          DEFAULT: "#FFFFFF",
        },
        text: {
          primary:   "#0F172A",
          secondary: "#475569",
          muted:     "#94A3B8",
          inverse:   "#FFFFFF",
        },
        border: {
          DEFAULT: "#E2E8F0",
          subtle:  "#F1F5F9",
        },
      },
    },
  },
  plugins: [],
};

export default config;
