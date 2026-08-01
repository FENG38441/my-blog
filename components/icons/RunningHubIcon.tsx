"use client";

import type { IconType } from "react-icons";

// RunningHub - AI 绘图算力平台
/* eslint-disable react/prop-types */
const RunningHubIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#1E1E2E"} />
    <circle cx="12" cy="12" r="7" fill="none" stroke="#FF6B35" strokeWidth="2" />
    <circle cx="12" cy="12" r="3" fill="#FF6B35" />
    <line x1="12" y1="2" x2="12" y2="5" stroke="#FF6B35" strokeWidth="2" strokeLinecap="round" />
    <line x1="12" y1="19" x2="12" y2="22" stroke="#FF6B35" strokeWidth="2" strokeLinecap="round" />
    <line x1="2" y1="12" x2="5" y2="12" stroke="#FF6B35" strokeWidth="2" strokeLinecap="round" />
    <line x1="19" y1="12" x2="22" y2="12" stroke="#FF6B35" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export default RunningHubIcon;
