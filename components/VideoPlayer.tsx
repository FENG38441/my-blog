"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";

const ReactPlayer = dynamic(() => import("react-player"), { ssr: false });

interface VideoPlayerProps {
  url: string;
  poster?: string;
  /** 距离视口多少 px 时开始预加载 */
  rootMargin?: string;
}

export default function VideoPlayer({
  url,
  poster,
  rootMargin = "200px",
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // IntersectionObserver 懒加载：只有当视频进入视口附近时才开始加载
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === "undefined") {
      // 不支持 IO 的浏览器直接加载
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin, threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl overflow-hidden bg-black select-none"
      style={{ paddingTop: "56.25%" }}
    >
      {/* 占位封面（在视频真正加载前显示，避免空白和不必要的请求） */}
      {!isLoaded && (
        <div
          className="absolute inset-0 bg-center bg-cover flex items-center justify-center"
          style={{
            backgroundImage: poster ? `url(${poster})` : undefined,
            backgroundColor: "#0a0a0a",
          }}
        >
          {!poster && (
            <div className="text-gray-500 text-sm font-medium flex flex-col items-center gap-2">
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              {isVisible ? (
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse [animation-delay:300ms]" />
                </div>
              ) : (
                <span>点击播放</span>
              )}
            </div>
          )}
          {poster && isVisible && !isLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
              <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center shadow-xl hover:scale-110 transition-transform">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="#1a1a1a"
                  className="ml-1"
                >
                  <polygon points="6 4 20 12 6 20 6 4" />
                </svg>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 视频播放器：仅在进入视口后才挂载，避免发 src 请求 */}
      {isVisible && (
        <ReactPlayer
          url={url}
          width="100%"
          height="100%"
          controls
          playsinline
          preload="metadata"
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            opacity: isLoaded ? 1 : 0,
            transition: "opacity 200ms ease",
          }}
          onReady={() => setIsLoaded(true)}
          light={poster || false}
          config={{
            file: {
              attributes: {
                controlsList: "nodownload",
                playsInline: true,
                "webkit-playsinline": "true",
                preload: "metadata",
              },
            },
          }}
        />
      )}
    </div>
  );
}
