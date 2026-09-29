/**
 * 邮件发送模块。
 * - Edge Runtime 兼容：推荐用 Resend / MailChannels 等基于 fetch 的邮件 API
 * - 本地 Node.js：可用 nodemailer + SMTP
 * - 未配置时：降级写入文件日志
 *
 * 方案 A - Resend（推荐，rest api 最简单，每月 100 封免费）:
 *   MAIL_API_URL=https://api.resend.com/emails
 *   MAIL_API_KEY=re_xxxxxxxxxxx
 *   MAIL_TO     收件邮箱
 *   MAIL_FROM   发件人（需在 Resend 验证域名或使用 onboarding@resend.dev）
 *
 * 方案 B - MailChannels（Cloudflare 免费，需 DNS SPF 验证）:
 *   MAILCHANNELS_ENABLED=true
 *   MAIL_TO     收件邮箱
 *   MAIL_FROM   发件人（需已验证域名）
 *
 * 方案 C - SMTP（仅本地 Node.js）:
 *   MAIL_USER   发件邮箱
 *   MAIL_PASS   邮箱授权码
 *   MAIL_HOST   SMTP 主机，默认 smtp.qq.com
 *   MAIL_PORT   SMTP 端口，默认 465
 *   MAIL_SECURE  是否 SSL，默认 true
 *   MAIL_TO     收件邮箱
 *   MAIL_FROM   发件人
 */

export interface ContactMailData {
  nick: string;
  contact?: string;
  content: string;
  date: string;
}

export interface SendResult {
  sent: boolean;
  reason?: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendContactMail(data: ContactMailData): Promise<SendResult> {
  const subject = `[博客留言] 来自「${data.nick}」的新留言`;
  const text = [
    `昵称：${data.nick}`,
    `联系方式：${data.contact || "（未填写）"}`,
    `留言时间：${data.date}`,
    ``,
    `留言内容：`,
    data.content,
  ].join("\n");

  const html = `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:16px;color:#1f2937;">
      <h2 style="margin:0 0 12px;font-size:16px;">你收到了一条新留言</h2>
      <p style="margin:4px 0;"><strong>昵称：</strong>${escapeHtml(data.nick)}</p>
      <p style="margin:4px 0;"><strong>联系方式：</strong>${escapeHtml(data.contact || "（未填写）")}</p>
      <p style="margin:4px 0;"><strong>留言时间：</strong>${escapeHtml(data.date)}</p>
      <div style="margin-top:12px;padding:12px;background:#f5f5f5;border-radius:8px;white-space:pre-wrap;line-height:1.6;">${escapeHtml(data.content)}</div>
    </div>`;

  return deliverMail(subject, text, html);
}

/* ---------------- 方案 A: 通用 fetch 邮件 API ---------------- */

async function sendViaApi(subject: string, text: string, html: string): Promise<boolean> {
  const apiUrl = process.env.MAIL_API_URL!;
  const apiKey = process.env.MAIL_API_KEY!;
  const to = process.env.MAIL_TO || "1940905115@qq.com";
  const from = process.env.MAIL_FROM || "onboarding@resend.dev";

  const resp = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!resp.ok) {
    const errBody = await resp.text().catch(() => "");
    console.error(`[mail] API 错误 ${resp.status}:`, errBody);
  }
  return resp.ok;
}

/* ---------------- 方案 B: MailChannels（Cloudflare 免费） ---------------- */

async function sendViaMailChannels(subject: string, text: string, html: string): Promise<boolean> {
  const to = process.env.MAIL_TO || "1940905115@qq.com";
  const from = process.env.MAIL_FROM;
  if (!from) {
    console.warn("[mail] MailChannels 需要设置 MAIL_FROM");
    return false;
  }

  const apiKey = process.env.MAILCHANNELS_API_KEY || "";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) {
    headers["X-MailChannels-Api-Key"] = apiKey;
  }

  const resp = await fetch("https://api.mailchannels.net/tx/v1/send", {
    method: "POST",
    headers,
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: { email: from },
      subject,
      content: [
        { type: "text/plain", value: text },
        { type: "text/html", value: html },
      ],
    }),
  });

  if (!resp.ok) {
    console.error(`[mail] MailChannels 错误 ${resp.status}:`, await resp.text().catch(() => ""));
  }
  return resp.ok;
}

/* ---------------- 方案 C: SMTP via nodemailer（仅本地 Node.js） ---------------- */

async function sendViaNodemailer(
  subject: string,
  text: string,
  html: string,
  user: string,
  pass: string,
): Promise<boolean> {
  // Cloudflare Pages 使用 Edge Runtime，不支持 Node.js 的 net/tls，因此
  // sendViaNodemailer 在这里作为纯兼容占位（永远返回 false）。
  // 如果本地需要 SMTP，可以在独立的 Node.js 脚本里使用 nodemailer，不要把它
  // 带到 Cloudflare Pages Functions 的构建产物中——否则 next-on-pages 的
  // 静态分析会尝试 nodemailer -> net/tls，导致 _worker.js 生成失败。
  console.warn(
    "[mail] SMTP via nodemailer is intentionally disabled in Cloudflare build " +
    "(nodemailer needs Node.js net/tls which are unavailable in Workers). " +
    "Please use MAIL_API_URL+MAIL_API_KEY (方案A) or MAILCHANNELS_ENABLED=true (方案B).",
  );
  void subject; void text; void html; void user; void pass;
  return false;
}

/* ---------------- 统一分发：API → MailChannels → SMTP → 日志降级 ---------------- */

async function deliverMail(subject: string, text: string, html: string): Promise<SendResult> {
  // 方案 A: 通用 fetch 邮件 API（推荐 Resend）
  if (process.env.MAIL_API_URL && process.env.MAIL_API_KEY) {
    try {
      const ok = await sendViaApi(subject, text, html);
      if (ok) return { sent: true };
      console.warn("[mail] API 发送失败，尝试下一方案");
    } catch (e) {
      console.warn("[mail] API 异常:", e);
    }
  }

  // 方案 B: MailChannels（Cloudflare 免费方案）
  if (process.env.MAILCHANNELS_ENABLED === "true") {
    try {
      const ok = await sendViaMailChannels(subject, text, html);
      if (ok) return { sent: true };
      console.warn("[mail] MailChannels 发送失败，尝试下一方案");
    } catch (e) {
      console.warn("[mail] MailChannels 异常:", e);
    }
  }

  // 方案 C: SMTP via nodemailer（仅本地 Node.js）
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;
  if (user && pass) {
    try {
      const ok = await sendViaNodemailer(subject, text, html, user, pass);
      if (ok) return { sent: true };
    } catch (e) {
      console.warn("[mail] SMTP 异常:", e);
    }
  }

  // 降级：写文件日志
  console.log(JSON.stringify({
    action: "mail-fallback",
    subject,
    text,
    to: process.env.MAIL_TO || "未配置",
    at: new Date().toISOString(),
  }));
  return { sent: false, reason: "未配置 SMTP，已写入本地邮件日志" };
}

/* ---------------- 创作者登录提醒 ---------------- */

/** 异常登录机器键 → 中文标签（邮件正文用；安全中心 UI 走 i18n 自行映射） */
const ANOMALY_LABELS: Record<string, string> = {
  device: "新设备",
  region: "新地区",
  ip: "新IP",
};

export interface LoginAlertData {
  login: string;
  provider: string;
  ip: string;
  country?: string;
  userAgent?: string;
  /** 异常登录特征（逗号分隔机器键 device/region/ip，来自 detectLoginAnomaly） */
  anomaly?: string;
}

/** 创作者（白名单账号）OAuth 登录成功后向站长邮箱发提醒，异常登录时主题与正文升级为红色告警 */
export async function sendLoginAlertMail(data: LoginAlertData): Promise<SendResult> {
  const anomalyText = (data.anomaly || "")
    .split(",")
    .filter(Boolean)
    .map((k) => ANOMALY_LABELS[k] || k)
    .join("、");
  const isAnomaly = Boolean(anomalyText);

  const subject = isAnomaly
    ? `[博客安全] ⚠️ 异常登录提醒：${data.login}（${data.provider}）`
    : `[博客安全] 创作者账号登录提醒：${data.login}（${data.provider}）`;
  const time = new Date().toISOString();
  const text = [
    isAnomaly ? `⚠️ 检测到异常登录特征：${anomalyText}` : `创作者账号发生一次 OAuth 登录：`,
    `用户名：${data.login}`,
    `平台：${data.provider}`,
    `IP：${data.ip || "（未知）"}`,
    `国家/地区：${data.country || "（未知）"}`,
    `设备：${data.userAgent || "（未知）"}`,
    `异常特征：${anomalyText || "无（常规登录）"}`,
    `时间：${time}`,
  ].join("\n");
  const anomalyBanner = isAnomaly
    ? `<p style="margin:0 0 12px;padding:10px 12px;background:#fef2f2;border:1px solid #fecaca;border-radius:8px;color:#b91c1c;font-weight:600;">⚠️ 检测到异常登录特征：${escapeHtml(anomalyText)}</p>`
    : "";
  const html = `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:16px;color:#1f2937;">
      <h2 style="margin:0 0 12px;font-size:16px;">创作者账号登录提醒</h2>
      ${anomalyBanner}
      <p style="margin:4px 0;"><strong>用户名：</strong>${escapeHtml(data.login)}</p>
      <p style="margin:4px 0;"><strong>平台：</strong>${escapeHtml(data.provider)}</p>
      <p style="margin:4px 0;"><strong>IP：</strong>${escapeHtml(data.ip || "（未知）")}</p>
      <p style="margin:4px 0;"><strong>国家/地区：</strong>${escapeHtml(data.country || "（未知）")}</p>
      <p style="margin:4px 0;"><strong>设备：</strong>${escapeHtml(data.userAgent || "（未知）")}</p>
      <p style="margin:4px 0;"><strong>异常特征：</strong>${escapeHtml(anomalyText || "无（常规登录）")}</p>
      <p style="margin:4px 0;"><strong>时间：</strong>${escapeHtml(time)}</p>
      <p style="margin-top:12px;color:#b91c1c;">若这不是你本人的操作，请立即调大 SESSION_EPOCH 吊销全部会话。</p>
    </div>`;
  return deliverMail(subject, text, html);
}
