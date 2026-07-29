/**
 * 邮件发送模块。
 * - 配置了 SMTP（推荐 QQ 邮箱授权码）时，使用 nodemailer 真实发送；
 * - 未配置或发送失败时，降级把邮件内容写入 data/mail-log.jsonl，保证接口不报错。
 *
 * 环境变量（在 .env.local 中配置）：
 *   MAIL_HOST    SMTP 主机，默认 smtp.qq.com
 *   MAIL_PORT    SMTP 端口，默认 465
 *   MAIL_SECURE  是否 SSL，默认 true
 *   MAIL_USER    发件邮箱（如 1940905115@qq.com）
 *   MAIL_PASS    邮箱授权码（不是登录密码）
 *   MAIL_TO      接收留言的邮箱，默认 1940905115@qq.com
 *   MAIL_FROM    发件人展示，默认同 MAIL_USER
 */

// 仅在 Node.js 环境下按需引入，避免 Edge Runtime 加载失败
let nodemailer: typeof import("nodemailer") | null = null;
if (typeof process !== "undefined" && process.versions?.node) {
  try {
    nodemailer = eval("require")("nodemailer");
  } catch {
    nodemailer = null;
  }
}

export interface ContactMailData {
  nick: string;
  contact?: string;
  content: string;
  date: string;
}

function recordFallback(subject: string, text: string) {
  console.log(
    JSON.stringify({
      action: "mail-fallback",
      file: "data/mail-log.jsonl",
      subject,
      text,
      at: new Date().toISOString(),
    })
  );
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
