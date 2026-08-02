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
  const to = process.env.MAIL_TO || "1940905115@qq.com";
  const from = process.env.MAIL_FROM || user;
  const host = process.env.MAIL_HOST || "smtp.qq.com";
  const port = Number(process.env.MAIL_PORT || 465);
  const secure = process.env.MAIL_SECURE !== "false";

  try {
    // Edge runtime 没有 require/module，动态回退
    if (typeof require === "undefined") {
      console.warn("[mail] 当前运行时不支持 nodemailer（Edge Runtime），跳过 SMTP");
      return false;
    }
    // 使用变量拼接避免 webpack 静态分析（Edge Runtime 构建时会尝试解析字符串 require）
    const NODEMAILER_MOD = "node" + "mailer";
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const nodemailerPkg = require(NODEMAILER_MOD);
    if (!nodemailerPkg || typeof nodemailerPkg.createTransport !== "function") {
      console.warn("[mail] nodemailer 未安装，请执行: npm i nodemailer");
      return false;
    }
    const transporter = nodemailerPkg.createTransport({ host, port, secure, auth: { user, pass } });
    const info = await transporter.sendMail({ from, to, subject, text, html });
    return Boolean(info && info.messageId);
  } catch (e) {
    // Edge Runtime 下 require 会被 webpack 拦截报 MODULE_NOT_FOUND，此处静默
    const err = e as { code?: string };
    if (err?.code === "MODULE_NOT_FOUND") {
      console.warn("[mail] nodemailer 未安装，跳过 SMTP（如需本地 SMTP: npm i nodemailer）");
      return false;
    }
    console.warn("[mail] SMTP 发送异常:", e);
    return false;
  }
}
