export const runtime = "edge";

import { NextResponse } from "next/server";
import { VISITOR_COOKIE, SESSION_COOKIE } from "@/lib/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(VISITOR_COOKIE);
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
