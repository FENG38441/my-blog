"use client";

import type { IconType } from "react-icons";

// LinkedIn logo - custom (since react-icons/si doesn't have it anymore)
/* eslint-disable react/prop-types */
const LinkedinIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="4" fill={props.color || "#6B7280"} />
    <path d="M6 9h3v8H6V9zm1.5-4.5a1.7 1.7 0 110 3.4 1.7 1.7 0 010-3.4zM10 9h2.9v1.1h.1c.4-.7 1.4-1.4 2.8-1.4 3 0 3.6 2 3.6 4.5V17h-3v-3.6c0-.9 0-2.1-1.3-2.1s-1.5 1-1.5 2V17h-3V9z" fill="white" />
  </svg>
);

export default LinkedinIcon;
