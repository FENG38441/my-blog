export const runtime = "edge";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function GET(req: NextRequest) {
  const clientIp = getClientIp(req);
  const rateResult = checkRateLimit("me-full", clientIp, 15, 60);
  if (!rateResult.allowed) {
    return NextResponse.json(
      { error: "请求过于频繁" },
      { status: 429 }
    );
  }

  const session = await getSession(req);
  if (!session.visitor) {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }

  const { login, provider, accessToken } = session.visitor;
  if (!accessToken) {
    return NextResponse.json({ error: "未授权" }, { status: 403 });
  }

  const authHeaders: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    "User-Agent": "myblog",
  };
  let userApi: string;
  let emailsApi: string;
  let orgsApi: string;
  let publicReposApi: string;

  if (provider === "gitee") {
    userApi = "https://gitee.com/api/v5/user";
    emailsApi = `https://gitee.com/api/v5/emails?access_token=${accessToken}`;
    orgsApi = `https://gitee.com/api/v5/user/orgs?access_token=${accessToken}`;
    publicReposApi = `https://gitee.com/api/v5/users/${login}/repos?per_page=20&sort=updated`;
  } else {
    authHeaders["Accept"] = "application/vnd.github+json";
    userApi = "https://api.github.com/user";
    emailsApi = "https://api.github.com/user/emails";
    orgsApi = "https://api.github.com/user/orgs";
    publicReposApi = `https://api.github.com/users/${login}/repos?per_page=20&sort=updated`;
  }

  try {
    const [userRes, emailsRes, orgsRes, reposRes] = await Promise.all([
      fetch(userApi, { headers: authHeaders }),
      fetch(emailsApi, { headers: authHeaders }),
      fetch(orgsApi, { headers: authHeaders }),
      fetch(publicReposApi, { headers: authHeaders }),
    ]);

    if (!userRes.ok) {
      return NextResponse.json(
        { error: "令牌已过期，请重新登录", code: "token_expired" },
        { status: 401 }
      );
    }

    const user = await userRes.json();
    const emails = emailsRes.ok ? await emailsRes.json() : [];
    const orgs = orgsRes.ok ? await orgsRes.json() : [];
    const repos = reposRes.ok ? await reposRes.json() : [];

    return NextResponse.json({
      provider: provider || "github",
      profile: {
        login: user.login,
        name: user.name,
        avatar: user.avatar_url,
        bio: user.bio,
        company: user.company,
        blog: user.blog,
        location: user.location,
        email: provider === "github"
          ? (emails as Array<{ email: string; primary: boolean; verified: boolean }>).find((e) => e.primary)?.email || user.email
          : user.email,
        publicRepos: user.public_repos,
        publicGists: user.public_gists,
        followers: user.followers,
        following: user.following,
        createdAt: user.created_at,
      },
      emails: Array.isArray(emails) ? emails.slice(0, 10) : [],
      repos: Array.isArray(repos)
        ? repos.slice(0, 20).map((r: Record<string, unknown>) => ({
            fullName: r.full_name || r.fullName,
            description: r.description,
            url: r.html_url || r.url,
            stars: r.stargazers_count || r.stars,
            language: r.language,
            updatedAt: r.updated_at || r.updatedAt,
          }))
        : [],
      organizations: Array.isArray(orgs)
        ? orgs.slice(0, 10).map((o: Record<string, unknown>) => ({
            login: o.login,
            avatar: o.avatar_url || o.avatar,
            description: o.description,
          }))
        : [],
    });
  } catch (err) {
    console.error("[me/full] fetch error:", err);
    return NextResponse.json({ error: "网络请求失败" }, { status: 502 });
  }
}
