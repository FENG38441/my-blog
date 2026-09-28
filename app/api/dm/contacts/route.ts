import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listContacts } from "@/lib/account";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** GET /api/dm/contacts —— 可发起私信的联系人（注册用户 + 站长，排除自己） */
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  const me = session.visitor?.login;
  if (!me) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  try {
    const contacts = await listContacts(me, session.creator);
    return NextResponse.json({ contacts });
  } catch {
    return NextResponse.json({ error: "D1_UNAVAILABLE" }, { status: 503 });
  }
}
