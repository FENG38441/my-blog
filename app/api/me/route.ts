export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSession(req);
  return NextResponse.json({
    creator: session.creator,
    visitor: session.visitor,
  });
}
