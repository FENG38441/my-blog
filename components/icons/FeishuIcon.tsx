"use client";

import type { IconType } from "react-icons";

// 飞书 Feishu/Lark - 蓝色品牌 + 飞鸟图案
/* eslint-disable react/prop-types */
const FeishuIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#3370FF"} />
    <path d="M4 8c0-1.5 1-2.5 2.5-2.5h3c1.5 0 3 1 3.5 2.5L12 12l5 5c1 1 2.5 1 3.5.5.5-.3 1-.8 1-1.5v-3c0-1-1-1.5-2-1L14 10l-3-5c-.5-1-1.5-1.5-2.5-1.5H5.5C4.5 3.5 3.5 4 3.5 5v3c0 1 1 1.5 2 1l3.5-2" fill="white" />
  </svg>
);

export default FeishuIcon;
