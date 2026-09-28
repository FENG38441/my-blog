import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isKnownIdentity } from "@/lib/account";
import { sendDm } from "@/lib/dm";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { logAudit } from "@/lib/security";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** POST /api/dm/send —— 发送私信 {to, content} */
export async function POST(req: NextRequest) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit("dm_send", `${me}:${ip}`, 20, 60);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "TOO_MANY_REQUESTS", retryAfter: rl.retryAfter },
      { status: 429 }
    );
  }

  let body: { to?: string; content?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "BAD_JSON" }, { status: 400 });
  }

  const to = (body.to || "").trim();
  const content = (body.content || "").trim();
  if (!to || !content) {
    return NextResponse.json({ error: "MISSING_FIELDS" }, { status: 400 });
  }
  if (content.length > 2000) {
    return NextResponse.json({ error: "CONTENT_TOO_LONG" }, { status: 400 });
  }
  if (to.toLowerCase() === me.toLowerCase()) {
    return NextResponse.json({ error: "CANNOT_SEND_TO_SELF" }, { status: 400 });
  }
  if (!(await isKnownIdentity(to))) {
    return NextResponse.json({ error: "RECIPIENT_NOT_FOUND" }, { status: 404 });
  }

  try {
    const msg = await sendDm(me, to, content);
    await logAudit(req, "dm_send", { actor: me, target: to });
    return NextResponse.json({ ok: true, message: msg });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
