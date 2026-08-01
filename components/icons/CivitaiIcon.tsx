"use client";

import type { IconType } from "react-icons";

// Civitai - AI 模型社区品牌
/* eslint-disable react/prop-types */
const CivitaiIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="12" cy="12" r="11" fill={props.color || "#27C493"} />
    <path d="M7 7l4.5 4.5L7 16l1.5 1.5L13 12l4.5 5.5L19 16l-4.5-4.5L19 7l-1.5-1.5L13 10l-4.5-4.5z" fill="white" />
  </svg>
);

export default CivitaiIcon;
