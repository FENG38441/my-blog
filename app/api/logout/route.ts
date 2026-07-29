export const runtime = "edge";

import { NextResponse } from "next/server";
import { SESSION_COOKIE, VISITOR_COOKIE } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(VISITOR_COOKIE);
  return res;
}
