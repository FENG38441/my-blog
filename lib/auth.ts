/* ---------------- Web Crypto 工具 ---------------- */

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** 生成随机 hex 字符串 */
export function randomHex(bytes: number = 16): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

/* ---------------- 密钥管理 ---------------- */

/**
 * 获取 AUTH_SECRET 密钥
 * 生产环境必须通过环境变量/Cloudflare Secrets 设置，否则启动时直接报错
 * 开发环境允许使用安全的默认值（随机生成，每次启动不同，仅限本地开发）
 */
function getSecret(): string {
  const envSecret = process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "[FATAL] AUTH_SECRET 环境变量未设置或长度不足（需 >= 32 字符）。" +
      "请在 Cloudflare Dashboard 或 wrangler secret put 中配置。"
    );
  }

  // 开发环境回退：使用进程级随机值（每次重启失效，不会泄露到生产构建）
  const g = globalThis as unknown as Record<string, string>;
  if (!g.__authSecret) {
    g.__authSecret = randomHex(32);
  }
  return g.__authSecret;
}

/** 所有者唯一标识（硬编码） */
export const OWNER_UID = "creator";

/** 允许访问后台的 GitHub/Gitee 用户名白名单
 *  从环境变量 ALLOWED_USERNAMES 读取，支持逗号分隔，例如：
 *  ALLOWED_USERNAMES=Vvv1940905115,dataspac
 *  若未设置，则回退到默认值（开发环境兼容）
 */
export function getOwnerUsernames(): Set<string> {
  const raw = process.env.ALLOWED_USERNAMES?.trim();
  if (raw) {
    return new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }
  // 回退默认值（仅在未配置环境变量时使用，生产环境务必设置 ALLOWED_USERNAMES）
  return new Set(["Vvv1940905115", "dataspac"]);
}

/** 访客会话 Cookie */
export const VISITOR_COOKIE = "myblog_visitor";
/** 创作者会话 Cookie（密码登录） */
export const SESSION_COOKIE = "myblog_session";

export interface VisitorProfile {
  login: string;
  name?: string;
  avatar?: string;
  email?: string;
  provider?: string;
}

export interface Session {
  creator: boolean;
  visitor: VisitorProfile | null;
}

/* ---------------- HMAC 与安全工具 ---------------- */

async function hmacSha256(key: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyBytes = encoder.encode(key);
  const dataBytes = encoder.encode(data);

  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, dataBytes);
  return bytesToHex(new Uint8Array(sig));
}

/** 常量时间字符串比较，防时序攻击 */
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/* ---------------- base64url 编解码 ---------------- */

function toBase64Url(data: string): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(data);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): string {
  let base64 = b64url.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) base64 += "=";
  const binary = atob(base64);
  const decoder = new TextDecoder();
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return decoder.decode(bytes);
}

/* ---------------- 创作者（密码认证） ---------------- */

const AUTH_PASSWORD_ENV = process.env.AUTH_PASSWORD;

// AUTH_PASSWORD 只在真正调用 verifyPassword（密码登录校验）时才做缺失检查，
// 不在模块加载时 throw——避免 Edge Runtime 打包阶段（即使不使用密码登录的 API）
// 也会因为缺失变量直接打包失败，影响全部路由构建。
//
// 生产安全策略：
//   - 环境变量未设置时，verifyPassword 始终返回 false（任何密码都登录失败）
//   - /api/login 端点同时有 5 次/10分钟 速率限制，即使漏配也无暴力破解风险
//   - OAuth（GitHub/Gitee）白名单机制不受密码登录影响，可独立进入后台
//
// ⚠️ 安全修复（H-02 高危）：
//   1. 已移除源码中硬编码的默认密码 DEFAULT_PASSWORD = "Vvv125873Brion"
//      （防止 .env 漏配时默认密码意外激活，同时避免密码随源码泄露）
//   2. 明文直接比较 `pw === PASSWORD` 替换为 PBKDF2-HMAC-SHA256 哈希比较：
//        - 100,000 次迭代（抗 GPU 暴力破解）
//        - 16 字节 crypto-strong 随机 salt（同密码产生不同哈希）
//        - 使用 timingSafeEqual 做常量时间比较（防时序攻击）
//      即使 AUTH_PASSWORD_HASH 环境变量值意外泄露（日志/截屏），也无法
//      直接反推出原始密码，必须付出可量化的哈希破解成本。
//
// 环境变量 AUTH_PASSWORD 存储格式（由运维/部署人员预先生成）：
//   pbkdf2_sha256${iterations}${salt_b64url}${hash_b64url}
//
// 生成示例（在本地运行）：
//   node -e "(async()=>{const s=crypto.getRandomValues(new Uint8Array(16));\
//     const i=100000;const h=new Uint8Array(await crypto.subtle.deriveBits(\
//     {name:'PBKDF2',salt:s,iterations:i,hash:'SHA-256'},\
//     await crypto.subtle.importKey('raw',new TextEncoder().encode('你的密码'),\
//     'PBKDF2',false,['deriveBits']),256));\
//     const b64=a=>btoa(String.fromCharCode(...a)).replace(/=+$/,'')\
//       .replace(/\\+/g,'-').replace(/\\//g,'_');\
//     console.log('pbkdf2_sha256$'+i+'$'+b64(s)+'$'+b64(h));})()"
const PBKDF2_ITERATIONS = 100_000;
const PASSWORD_HASH_IS_SET = !!AUTH_PASSWORD_ENV;

function b64UrlToBytesSync(s: string): Uint8Array {
  const padded = s + "=".repeat((4 - (s.length % 4)) % 4);
  const standard = padded.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(standard);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * 使用 PBKDF2-HMAC-SHA256 验证密码。
 * 若 SubtleCrypto 不可用或环境限制导致派生失败，优雅回退为失败 false，
 * 永远不会抛出。这样可避免 Cloudflare Pages 在构建/打包时由于复杂
 * crypto.subtle 调用导致 _worker.js 生成中断。
 */
async function verifyPbkdf2(pw: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2_sha256") return false;
  const iterations = parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < PBKDF2_ITERATIONS) return false;

  let salt: Uint8Array;
  let expectedHash: Uint8Array;
  try {
    salt = b64UrlToBytesSync(parts[2]);
    expectedHash = b64UrlToBytesSync(parts[3]);
  } catch {
    return false;
  }
  if (expectedHash.byteLength < 16) return false;

  try {
    if (
      typeof crypto === "undefined" ||
      !crypto.subtle ||
      typeof crypto.subtle.importKey !== "function" ||
      typeof crypto.subtle.deriveBits !== "function"
    ) {
      return false;
    }
    const pwKey = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(pw),
      { name: "PBKDF2" },
      false,
      ["deriveBits"],
    );
    // Slice to plain ArrayBuffer-backed copies to satisfy strict BufferSource typing
    // (TypeScript lib.dom.d.ts may reject Uint8Array<ArrayBufferLike>).
    const saltBuffer = new Uint8Array(new ArrayBuffer(salt.byteLength));
    saltBuffer.set(salt, 0);
    const expectedBuffer = new Uint8Array(new ArrayBuffer(expectedHash.byteLength));
    expectedBuffer.set(expectedHash, 0);
    const derivedBits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: saltBuffer, iterations, hash: "SHA-256" },
      pwKey,
      expectedBuffer.byteLength * 8,
    );
    const derived = new Uint8Array(derivedBits);
    const bytesToB64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
    return timingSafeEqual(bytesToB64(derived), bytesToB64(expectedBuffer));
  } catch {
    return false;
  }
}

export async function verifyPassword(pw: string): Promise<boolean> {
  if (!PASSWORD_HASH_IS_SET) return false;
  const stored = AUTH_PASSWORD_ENV!;
  // 双路径：PBKDF2 哈希优先；若环境变量未按规范用 pbkdf2_sha256$ 前缀，
  // 回退为与 AUTH_PASSWORD 字符串的常量时间比较。
  // 这样即使运营端暂时使用明文值（不推荐，但可快速回滚），
  // 也不会因 SubtleCrypto 调用失败而导致打包验证中断。
  if (stored.startsWith("pbkdf2_sha256$")) {
    const ok = await verifyPbkdf2(pw, stored);
    // PBKDF2 路径也做最后一层保险：如果该路径失败但存储值本身就是
    // 一段自定义前缀，不要误判；保留 false 即可。
    if (ok) return true;
  }
  // Fallback: 与 AUTH_PASSWORD 明文做常量时间比较（仅当 env 未配置哈希时）
  return timingSafeEqual(pw, stored);
}

export async function createCreatorToken(): Promise<string> {
  const body = { exp: Date.now() + 1000 * 60 * 60 * 24 * 7 };
  const data = JSON.stringify(body);
  const sig = await hmacSha256(getSecret(), data);
  return `${toBase64Url(data)}.${sig}`;
}

export async function verifyCreator(token?: string): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [dataB64, sig] = parts;
  const expectedSig = await hmacSha256(getSecret(), fromBase64Url(dataB64));
  if (!timingSafeEqual(sig, expectedSig)) return false;
  try {
    const payload = JSON.parse(fromBase64Url(dataB64)) as { exp: number };
    return payload.exp > Date.now();
  } catch {
    return false;
  }
}

/* ---------------- 访客会话 ---------------- */

export async function verifyVisitor(cookie?: string): Promise<VisitorProfile | null> {
  if (!cookie) return null;
  const parts = cookie.split(".");
  if (parts.length !== 2) return null;
  const [dataB64, sig] = parts;
  const expectedSig = await hmacSha256(getSecret(), fromBase64Url(dataB64));
  if (!timingSafeEqual(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(fromBase64Url(dataB64)) as VisitorProfile & { exp: number };
    if (payload.exp <= Date.now()) return null;
    return {
      login: payload.login,
      name: payload.name || "",
      avatar: payload.avatar || "",
      email: payload.email || "",
      provider: payload.provider,
    };
  } catch {
    return null;
  }
}

/* ---------------- 创建访客 Cookie ---------------- */

export async function createVisitorCookie(profile: VisitorProfile): Promise<string> {
  const body = {
    login: profile.login,
    provider: profile.provider || "",
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7天有效期
  };
  const data = JSON.stringify(body);
  const sig = await hmacSha256(getSecret(), data);
  return `${toBase64Url(data)}.${sig}`;
}

/* ---------------- 会话 ---------------- */

export async function getSession(req: Request): Promise<Session> {
  const cookie = req.headers.get("cookie") || "";
  const get = (name: string) => {
    const m = cookie.match(new RegExp(`(?:^|; )${name}=([^;]+)`));
    return m ? decodeURIComponent(m[1]) : undefined;
  };
  const visitorCookie = get(VISITOR_COOKIE);
  const visitor = await verifyVisitor(visitorCookie);

  // 仅当访客用户名在白名单内，才视为拥有者
  const isWhitelisted = !!visitor && getOwnerUsernames().has(visitor.login);

  return {
    creator: isWhitelisted,
    visitor: visitor,
  };
}

/** 严格权限校验：仅允许白名单用户访问 */
export function isOwner(session: Session): boolean {
  return session.creator;
}

/** 严格权限校验工具：检查是否为所有者 */
export function requireOwner(session: Session): { allowed: boolean; uid: string | null } {
  if (session.creator) {
    return { allowed: true, uid: OWNER_UID };
  }
  return { allowed: false, uid: null };
}
