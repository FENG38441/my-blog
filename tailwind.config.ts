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
  plugins: [
    // ===== 暗色主题：用 CSS 变量动态切换 =====
    function ({ addBase }) {
      addBase({
        // 亮色 — Tailwind 默认
        ":root": {
          "--tw-bg-page":     "#F8FAFC",
          "--tw-bg-surface":  "#FFFFFF",
          "--tw-bg-card":     "#FFFFFF",
          "--tw-bg-hover":    "#F1F5F9",
          "--tw-bg-muted":    "#F8FAFC",
          "--tw-text-primary":   "#0F172A",
          "--tw-text-secondary": "#475569",
          "--tw-text-muted":     "#94A3B8",
          "--tw-border":    "#E2E8F0",
          "--tw-border-subtle": "#F1F5F9",
          "--tw-primary":   "#2563EB",
          "--tw-shadow-card": "0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04)",
          "--tw-shadow-card-hover": "0 8px 24px -8px rgba(37,99,235,0.2)",
        },
        // 暗色 — 中性深灰，仿 B 站 / 抖音暗色
        ".dark": {
          "--tw-bg-page":     "#0E0E0E",   // body 页面底
          "--tw-bg-surface":  "#161616",   // 导航栏 / Footer / 侧栏
          "--tw-bg-card":     "#1F1F1F",   // 卡片 / 弹窗（最亮）
          "--tw-bg-hover":    "#292929",   // hover / 选中
          "--tw-bg-muted":    "#181818",   // 次级面板
          "--tw-text-primary":   "#E8E8E8",
          "--tw-text-secondary": "#B8B8B8",
          "--tw-text-muted":     "#888888",
          "--tw-border":    "#2B2B2B",
          "--tw-border-subtle": "#222222",
          "--tw-primary":   "#2563EB",
          "--tw-shadow-card": "0 1px 2px rgba(0,0,0,0.5)",
          "--tw-shadow-card-hover": "0 8px 24px -8px rgba(0,0,0,0.7)",
        },
      });
    },
  ],
};

export default config;
