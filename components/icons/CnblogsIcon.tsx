"use client";

import type { IconType } from "react-icons";

// Cnblogs - 博客园品牌
/* eslint-disable react/prop-types */
const CnblogsIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#4A7EBB"} />
    <path d="M6 5h3c3 0 5 2 5 4.5S12 14 9 14H6V5zm3 2v5h1.5c2 0 3-1.5 3-2.5S12.5 7 10.5 7H9z" fill="white" />
    <path d="M15 5h2l3 9-2 .5-2-6-1 6H15l-.5-6L13.5 5z" fill="white" />
  </svg>
);

export default CnblogsIcon;
