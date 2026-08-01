"use client";

import type { IconType } from "react-icons";

// 腾讯 Tencent - 企鹅剪影简化版
/* eslint-disable react/prop-types */
const TencentIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#006EFF"} />
    <path d="M12 3C8.5 3 6 5.5 6 9c0 1.5.3 2.8.8 3.9-.5.8-1.3 2-1.3 2.7 0 .4.3.6.6.6.3 0 .7-.2 1-.4.2.3.4.6.6.9-.8.3-1.8.9-1.8 1.7 0 1.4 2.5 2.6 6.1 2.6s6.1-1.2 6.1-2.6c0-.8-1-1.4-1.8-1.7.2-.3.4-.6.6-.9.3.2.7.4 1 .4.3 0 .6-.2.6-.6 0-.7-.8-1.9-1.3-2.7.5-1.1.8-2.4.8-3.9 0-3.5-2.5-6-6-6zm-1 4c.6 0 1 .7 1 1.5S11.6 10 11 10s-1-.7-1-1.5.4-1.5 1-1.5zm2.5 3c-.3 0-.5-.4-.5-.8s.2-.7.5-.7.5.4.5.7-.2.8-.5.8z" fill="white" />
  </svg>
);

export default TencentIcon;
