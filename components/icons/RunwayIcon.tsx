"use client";

import type { IconType } from "react-icons";

// Runway - AI 视频生成品牌
/* eslint-disable react/prop-types */
const RunwayIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#000000"} />
    <rect x="4" y="6" width="4" height="12" rx="1" fill="white" />
    <rect x="10" y="6" width="4" height="12" rx="1" fill="white" opacity="0.7" />
    <rect x="16" y="6" width="4" height="12" rx="1" fill="white" opacity="0.4" />
  </svg>
);

export default RunwayIcon;
