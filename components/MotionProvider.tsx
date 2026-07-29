"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

type MotionCtx = { reduced: boolean; toggle: () => void };

const Ctx = createContext<MotionCtx>({ reduced: false, toggle: () => {} });

export function MotionProvider({ children }: { children: React.ReactNode }) {
  const [reduced, setReduced] = useState(false);

  // 初始化：手动设置优先，否则跟随系统“减少动态效果”偏好
  useEffect(() => {
    const saved = localStorage.getItem("motion");
    const sysReduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const initial = saved === "off" || (saved === null && sysReduce);
    setReduced(initial);
    document.documentElement.classList.toggle("reduce-motion", initial);
  }, []);

  const toggle = useCallback(() => {
    setReduced((prev) => {
      const next = !prev;
      localStorage.setItem("motion", next ? "off" : "on");
      document.documentElement.classList.toggle("reduce-motion", next);
      return next;
    });
  }, []);

  return <Ctx.Provider value={{ reduced, toggle }}>{children}</Ctx.Provider>;
}

export function useMotion() {
  return useContext(Ctx);
}
