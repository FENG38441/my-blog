/**
 * TOTP（RFC 6238）实现 —— 仅依赖 Web Crypto，兼容 Edge Runtime
 * -------------------------------------------------------
 * - 用于创作者后台的二次验证（MFA）：TOTP_SECRET 环境变量存 base32 密钥
 * - 兼容 Google Authenticator / 微信小程序「腾讯身份验证器」等标准验证器 App
 * - 算法 HMAC-SHA-1，6 位数字，步长 30 秒，允许 ±1 步时钟偏移
 */

/** base32（RFC 4648 A-Z2-7）解码为字节 */
export function base32Decode(input: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.toUpperCase().replace(/[\s-]/g, "").replace(/=+$/, "");
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) continue;
    buffer = (buffer << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(bytes);
}

/** 生成随机 base32 密钥（默认 20 字节 = 160 位，标准强度） */
export function generateTotpSecret(byteLen = 20): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const arr = new Uint8Array(byteLen);
  crypto.getRandomValues(arr);
  let out = "";
  // 每 5 bit 一个字符，20 字节 → 32 字符
  for (let i = 0; i < byteLen * 8; i += 5) {
    const byteIdx = Math.floor(i / 8);
    const bitOffset = i % 8;
    let chunk: number;
    if (bitOffset <= 3) {
      chunk = (arr[byteIdx] >> (3 - bitOffset)) & 0x1f;
    } else {
      chunk =
        ((arr[byteIdx] << (bitOffset - 3)) |
          (byteIdx + 1 < byteLen ? arr[byteIdx + 1] >> (11 - bitOffset) : 0)) &
        0x1f;
    }
    out += alphabet[chunk];
  }
  return out;
}

/** 计数器 → 8 字节大端（HOTP 规范） */
function counterBytes(counter: number): Uint8Array {
  const bytes = new Uint8Array(8);
  // JS Number 安全整数范围内，用两个 32 位拼接即可
  const hi = Math.floor(counter / 0x100000000);
  const lo = counter >>> 0;
  for (let i = 0; i < 4; i++) {
    bytes[i] = (hi >>> (24 - i * 8)) & 0xff;
    bytes[4 + i] = (lo >>> (24 - i * 8)) & 0xff;
  }
  return bytes;
}

async function hmacSha1(keyBytes: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes as unknown as ArrayBuffer,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, data as unknown as ArrayBuffer);
  return new Uint8Array(sig);
}

/** HOTP（RFC 4226）动态截取 */
async function hotp(secretBytes: Uint8Array, counter: number): Promise<string> {
  const digest = await hmacSha1(secretBytes, counterBytes(counter));
  const offset = digest[digest.length - 1] & 0x0f;
  const code =
    (((digest[offset] & 0x7f) << 24) |
      ((digest[offset + 1] & 0xff) << 16) |
      ((digest[offset + 2] & 0xff) << 8) |
      (digest[offset + 3] & 0xff)) %
    1000000;
  return code.toString().padStart(6, "0");
}

/** 常量时间字符串比较，防时序攻击 */
export function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * 校验 6 位 TOTP 动态码
 * @param code 用户输入的 6 位数字
 * @param secretBase32 base32 密钥（TOTP_SECRET 环境变量）
 * @param window 允许的时钟偏移步数（默认 ±1，即 ±30 秒）
 */
export async function verifyTotp(
  code: string,
  secretBase32: string,
  window = 1
): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false;
  const secretBytes = base32Decode(secretBase32);
  if (secretBytes.length === 0) return false;
  const counter = Math.floor(Date.now() / 1000 / 30);
  for (let i = -window; i <= window; i++) {
    const expected = await hotp(secretBytes, counter + i);
    if (timingSafeEqualStr(code, expected)) return true;
  }
  return false;
}
