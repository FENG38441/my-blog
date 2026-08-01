"use client";

import type { IconType } from "react-icons";

// Amazon - 橙色品牌 + 笑容弧线
/* eslint-disable react/prop-types */
const AmazonIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill="#232F3E" />
    <text x="12" y="14" textAnchor="middle" fill="white" fontSize="10" fontWeight="bold" fontFamily="Arial">a</text>
    <path d="M3 16c2.5 2 6 3 9 3s6.5-1 9-3" stroke={props.color || "#FF9900"} strokeWidth="2" strokeLinecap="round" fill="none" />
    <path d="M17 14l2 1-1 2" stroke={props.color || "#FF9900"} strokeWidth="1.5" strokeLinecap="round" fill="none" />
  </svg>
);

export default AmazonIcon;
