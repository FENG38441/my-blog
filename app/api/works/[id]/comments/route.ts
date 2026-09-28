import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getCommentsAsync, addCommentAsync } from "@/lib/engagement";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
export const runtime = "edge";

const COMMENT_RATE_STORE = "comment_api";
const COMMENT_MAX_REQUESTS = 5;
const COMMENT_WINDOW_SECONDS = 60;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return NextResponse.json({ comments: await getCommentsAsync(id) });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit(
    COMMENT_RATE_STORE,
    clientIp,
    COMMENT_MAX_REQUESTS,
    COMMENT_WINDOW_SECONDS
  );

  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "评论过于频繁，请稍后再试" },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateResult.retryAfter ?? COMMENT_WINDOW_SECONDS),
        },
      }
    );
  }

  const session = await getSession(req);
  if (!session.visitor) {
    return NextResponse.json({ error: "请使用 GitHub 登录后再评论" }, { status: 401 });
  }

  let body: { content?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求格式错误" }, { status: 400 });
  }

  const content = String(body.content || "").trim();
  if (!content) {
    return NextResponse.json({ error: "评论内容不能为空" }, { status: 400 });
  }
  if (content.length > 2000) {
    return NextResponse.json({ error: "评论内容最长 2000 字符" }, { status: 400 });
  }

  const comment = await addCommentAsync(id, {
    login: session.visitor.login,
    name: session.visitor.name || session.visitor.login,
    avatar: session.visitor.avatar || "",
    content,
  });
  return NextResponse.json({ ok: true, comment });
}
