"use client";

import type { IconType } from "react-icons";

// 商汤科技 Sensetime - 红色品牌色 + 几何化 AI 视觉
/* eslint-disable react/prop-types */
const SensetimeIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="11" fill={props.color || "#E60012"} />
    <circle cx="12" cy="12" r="4.5" fill="none" stroke="white" strokeWidth="1.5" />
    <circle cx="12" cy="12" r="1.8" fill="white" />
    <line x1="12" y1="2.5" x2="12" y2="5.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="12" y1="18.5" x2="12" y2="21.5" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="2.5" y1="12" x2="5.5" y2="12" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="18.5" y1="12" x2="21.5" y2="12" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export default SensetimeIcon;
