"use client";

import type { IconType } from "react-icons";

// U Lifestyle - 红色品牌 + 白色 U 字母
/* eslint-disable react/prop-types */
const ULifestyleIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#E60012"} />
    <path d="M6 4.5v7.5c0 3 2 5 6 5s6-2 6-5V4.5h-3v7.5c0 1.8-1 3-3 3s-3-1.2-3-3V4.5H6z" fill="white" />
  </svg>
);

export default ULifestyleIcon;
