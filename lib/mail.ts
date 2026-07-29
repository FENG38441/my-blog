import path from "path";

/**
 * 邮件发送模块。
 * - 配置了 SMTP（推荐 QQ 邮箱授权码）时，使用 nodemailer 真实发送；
 * - 未配置或发送失败时，仅在控制台记录（云端文件系统是只读的，无法再写本地日志文件）。
 *
 * 环境变量（在 .env.local 或 Cloudflare Pages 的 Environment Variables 中配置）：
 *   MAIL_HOST    SMTP 主机，默认 smtp.qq.com
 *   MAIL_PORT    SMTP 端口，默认 465
 *   MAIL_SECURE  是否 SSL，默认 true
 *   MAIL_USER    发件邮箱（如 1940905115@qq.com）
 *   MAIL_PASS    邮箱授权码（不是登录密码）
 *   MAIL_TO      接收留言的邮箱，默认 1940905115@qq.com
 *   MAIL_FROM    发件人展示，默认同 MAIL_USER
 */

// 仅在已安装时按需引入，避免未安装导致启动崩溃
let nodemailer: typeof import("nodemailer") | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  nodemailer = require("nodemailer");
} catch {
  nodemailer = null;
}

export interface ContactMailData {
  nick: string;
  contact?: string;
  content: string;
  date: string;
}

function recordFallback(subject: string, text: string) {
  // Cloudflare Pages / Workers 环境中本地文件系统只读，改为仅在控制台打印
  // （若启用了 Workers Observability，日志会被 Cloudflare 收集保留）
  try {
    const line = JSON.stringify({
      subject,
      text,
      at: new Date().toISOString(),
      file: path.join("data", "mail-log.jsonl"),
    });
    console.log("[MAIL FALLBACK]", line);
  } catch {
    /* 忽略 */
  }
}

export interface SendResult {
  sent: boolean;
  reason?: string;
}

export async function sendContactMail(
  data: ContactMailData
): Promise<SendResult> {
  const host = process.env.MAIL_HOST || "smtp.qq.com";
  const port = Number(process.env.MAIL_PORT || 465);
  const secure = (process.env.MAIL_SECURE ?? "true") !== "false";
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASS;
  const to = process.env.MAIL_TO || "1940905115@qq.com";
  const from = process.env.MAIL_FROM || user || to;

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
      <p style="margin:4px 0;"><strong>联系方式：</strong>${escapeHtml(
        data.contact || "（未填写）"
      )}</p>
      <p style="margin:4px 0;"><strong>留言时间：</strong>${escapeHtml(data.date)}</p>
      <div style="margin-top:12px;padding:12px;background:#f5f5f5;border-radius:8px;white-space:pre-wrap;line-height:1.6;">${escapeHtml(
        data.content
      )}</div>
    </div>`;

  if (!nodemailer || !user || !pass) {
    recordFallback(subject, text);
    return { sent: false, reason: "未配置 SMTP，已写入本地邮件日志" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    });
    await transporter.sendMail({ from, to, subject, text, html });
    return { sent: true };
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    recordFallback(subject, text);
    return { sent: false, reason };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
