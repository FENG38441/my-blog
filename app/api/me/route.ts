import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = getSession(req);
  return NextResponse.json({
    creator: session.creator,
    visitor: session.visitor,
  });
}
