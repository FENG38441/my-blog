import { NextResponse } from "next/server";
import { storage } from "@/lib/db";

export const runtime = "edge";

export async function GET() {
  const db = storage.db;
  if (!db) return NextResponse.json({ error: "NO_D1" });
  const rows = (await db.prepare("SELECT type, status, owner_id, substr(title,1,30) as title, created_at FROM works ORDER BY created_at DESC").all()).results;
  const byOwner = (await db.prepare("SELECT owner_id, COUNT(*) as cnt FROM works GROUP BY owner_id").all()).results;
  const byStatus = (await db.prepare("SELECT status, COUNT(*) as cnt FROM works GROUP BY status").all()).results;
  return NextResponse.json({ total: rows.length, byOwner, byStatus, rows });
}
