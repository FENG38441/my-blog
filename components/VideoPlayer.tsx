"use client";

import dynamic from "next/dynamic";

const ReactPlayer = dynamic(() => import("react-player"), { ssr: false });

export default function VideoPlayer({ url }: { url: string }) {
  return (
    <div
      className="relative w-full rounded-xl overflow-hidden bg-black"
      style={{ paddingTop: "56.25%" }}
    >
      <ReactPlayer
        url={url}
        width="100%"
        height="100%"
        controls
        style={{ position: "absolute", top: 0, left: 0 }}
        config={{
          file: { attributes: { controlsList: "nodownload" } },
        }}
      />
    </div>
  );
}
