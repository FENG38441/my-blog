"use client";

import dynamic from "next/dynamic";

// 下方区块走动态引入：JS 不进初始脚本清单，避免与首屏海报（LCP）抢带宽。
// next/dynamic 必须在客户端边界内才会产生 chunk 拆分，因此独立成 client 壳导出。
export const ContactClient = dynamic(() => import("./ContactClient"));
export const FollowSection = dynamic(() => import("./FollowSection"));
export const ProductSection = dynamic(() => import("./ProductSection"));
