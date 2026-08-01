"use client";

import type { IconType } from "react-icons";

// 腾讯云 Tencent Cloud - 蓝色云服务品牌 + 云朵图案
/* eslint-disable react/prop-types */
const TencentCloudIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#006EFF"} />
    <path d="M7 14c-2.2 0-4-1.8-4-4s1.8-4 4-4c.5 0 1 0 1.5.2C9.2 4.5 11.4 3 14 3c3.3 0 6 2.7 6 6 0 .3 0 .7-.1 1C21 10.6 22 12.1 22 14c0 2.2-1.8 4-4 4H7z" fill="white" opacity="0.95" />
    <path d="M9 12h6M12 9v6" stroke={props.color || "#006EFF"} strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export default TencentCloudIcon;
