/**
 * 邮件发送模块。
 * - Edge Runtime 兼容：推荐用 Resend（基于 fetch 的邮件 API）
 * - 本地 Node.js：可用 nodemailer + SMTP
 * - 未配置时：降级写入文件日志
 *
 * 方案 A - Resend（推荐，rest api 最简单，每月 100 封免费）:
 *   MAIL_API_URL=https://api.resend.com/emails
 *   MAIL_API_KEY=re_xxxxxxxxxxx
 *   MAIL_TO     收件邮箱
 *   MAIL_FROM   发件人（需在 Resend 验证域名）
 *
 * 方案 B - SMTP（仅本地 Node.js）:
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

/* ---------------- 方案 A: Resend（通用 fetch 邮件 API） ---------------- */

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
    console.error(`[mail] Resend API 错误 ${resp.status}:`, errBody);
  }
  return resp.ok;
}

/* ---------------- 方案 B: SMTP via nodemailer（仅本地 Node.js） ---------------- */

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
    "Please use MAIL_API_URL+MAIL_API_KEY (Resend) instead.",
  );
  void subject; void text; void html; void user; void pass;
  return false;
}

/* ---------------- 统一分发：Resend → SMTP → 日志降级 ---------------- */

async function deliverMail(subject: string, text: string, html: string): Promise<SendResult> {
  // 方案 A: Resend（通用 fetch 邮件 API）
  if (process.env.MAIL_API_URL && process.env.MAIL_API_KEY) {
    try {
      const ok = await sendViaApi(subject, text, html);
      if (ok) return { sent: true };
      console.warn("[mail] Resend 发送失败，尝试下一方案");
    } catch (e) {
      console.warn("[mail] Resend 异常:", e);
    }
  }

  // 方案 B: SMTP via nodemailer（仅本地 Node.js）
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

/* ---------------- 邮箱验证码 ---------------- */

/**
 * 直接发到指定收件人邮箱（验证码专用），仅走 Resend。
 * 未配置时回退到控制台日志并返回 { sent: false }（本地开发方便联调）。
 */
export async function deliverMailTo(
  toEmail: string,
  subject: string,
  text: string,
  html: string
): Promise<SendResult> {
  const apiUrl = process.env.MAIL_API_URL;
  const apiKey = process.env.MAIL_API_KEY;
  const from = process.env.MAIL_FROM || "onboarding@resend.dev";
  if (apiUrl && apiKey) {
    try {
      const resp = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ from, to: [toEmail], subject, text, html }),
      });
      if (resp.ok) return { sent: true };
      console.error(`[mail] Resend API 错误 ${resp.status}:`, await resp.text().catch(() => ""));
    } catch (e) {
      console.warn("[mail] Resend 异常:", e);
    }
  }

  console.log(
    JSON.stringify({
      action: "mail-fallback-to",
      to: toEmail,
      subject,
      text,
      at: new Date().toISOString(),
    })
  );
  return { sent: false, reason: "未配置发件渠道，已写入控制台日志" };
}

/** 发送邮箱验证码（注册 / 邮箱密码登录通用） */
export async function sendVerificationCodeMail(
  email: string,
  code: string
): Promise<SendResult> {
  const subject = `[博客] 您的邮箱验证码`;
  const text = [
    `您好，`,
    `您的邮箱验证码为：${code}`,
    `5 分钟内有效，请勿泄露给他人。`,
    `如非您本人操作，请忽略此邮件。`,
  ].join("\n");
  const html = `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:24px;color:#1f2937;max-width:420px;">
      <h2 style="margin:0 0 16px;font-size:18px;">邮箱验证码</h2>
      <p style="margin:0 0 8px;font-size:14px;">您好，</p>
      <p style="margin:0 0 20px;font-size:14px;">您的邮箱验证码为：</p>
      <div style="background:#f5f5f5;border:1px solid #e5e5e5;border-radius:8px;padding:16px 20px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;">${escapeHtml(code)}</div>
      <p style="margin:20px 0 0;font-size:12px;color:#6b7280;">5 分钟内有效，请勿泄露给他人。如非您本人操作，请忽略此邮件。</p>
    </div>`;
  return deliverMailTo(email, subject, text, html);
}

/** 发送邮箱验证 / 密码重置链接（注册后异步发送，不阻塞注册） */
export async function sendAccountLinkMail(
  email: string,
  opts: { type: "verify" | "reset"; url: string }
): Promise<SendResult> {
  const isVerify = opts.type === "verify";
  const subject = isVerify ? "[博客] 验证您的邮箱" : "[博客] 重置您的密码";
  const label = isVerify ? "验证邮箱" : "重置密码";
  const text = [
    `您好，`,
    `请点击以下链接${label}：`,
    opts.url,
    ``,
    isVerify
      ? "验证后可正常发送私信。如非您本人操作，请忽略此邮件。"
      : "链接 15 分钟内有效。如非您本人操作，请忽略此邮件。",
  ].join("\n");
  const html = `
    <div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;padding:24px;color:#1f2937;max-width:480px;">
      <h2 style="margin:0 0 16px;font-size:18px;">${label}</h2>
      <p style="margin:0 0 20px;font-size:14px;">您好，请点击下方按钮${label}：</p>
      <a href="${escapeHtml(opts.url)}" style="display:inline-block;padding:12px 24px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none;font-size:14px;">${label}</a>
      <p style="margin:20px 0 0;font-size:12px;color:#6b7280;">${
        isVerify
          ? "验证后可正常发送私信。如非您本人操作，请忽略此邮件。"
          : "链接 15 分钟内有效。如非您本人操作，请忽略此邮件。"
      }</p>
    </div>`;
  return deliverMailTo(email, subject, text, html);
}
