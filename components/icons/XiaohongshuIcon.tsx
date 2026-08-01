"use client";

import type { IconType } from "react-icons";

// 小红书 Xiaohongshu - 红色圆角 + 白色 "小" 字符图案
/* eslint-disable react/prop-types */
const XiaohongshuIcon: IconType = (props) => (
  <svg width={Number(props.size) || 22} height={Number(props.size) || 22} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="24" height="24" rx="5" fill={props.color || "#FF2442"} />
    <path d="M12 5c-3 0-5 2-5 4.5 0 1.5.5 2.5 1.5 3.2-.3.5-.5 1.2-.5 1.8 0 .3.2.5.5.5.7 0 1.5-.5 2-1 .5.3 1 .4 1.5.4s1-.1 1.5-.4c.5.5 1.3 1 2 1 .3 0 .5-.2.5-.5 0-.6-.2-1.3-.5-1.8 1-.7 1.5-1.7 1.5-3.2C17 7 15 5 12 5zm-3 4.5c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5-1.3 2.5-3 2.5-3-1-3-2.5z" fill="white" />
    <path d="M8 14l-1 2c-.2.4.2.8.6.6l1-.3.5 1c.2.4.6.2.6-.2l-.5-1.3c.4-.2.8-.4 1.2-.4s.8.2 1.2.4l-.5 1.3c0 .4.4.6.6.2l.5-1 1 .3c.4.2.8-.2.6-.6l-1-2c-.5-.5-1.2-.8-2-.8s-1.5.3-2 .8z" fill="white" />
  </svg>
);

export default XiaohongshuIcon;
