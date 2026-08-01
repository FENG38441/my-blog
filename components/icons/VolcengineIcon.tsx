"use client";

import type { IconType } from "react-icons";

// 火山引擎 Volcengine - 蓝色闪电品牌
/* eslint-disable react/prop-types */
const VolcengineIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#165DFF"} />
    <path d="M13 3L5 14h6l-1 7 9-12h-6l0-6z" fill="white" />
  </svg>
);

export default VolcengineIcon;
