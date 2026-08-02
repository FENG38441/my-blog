# 项目安全审查报告

**审查日期**: 2026-08-02  
**技术栈**: Next.js 14.2.5 (App Router) + TypeScript 5.5.4 + Cloudflare Pages/D1/R2  
**部署平台**: Cloudflare Pages (Edge Runtime)

---

## 执行摘要

本项目整体安全基线**良好**，在以下方面有扎实的实现：
- 三层授权防护（中间件路由守卫 + API 白名单校验 + 前端入口隐藏）
- 所有 Cookie 均设置了 `HttpOnly + Secure + SameSite=Lax`
- CSP、HSTS、X-Frame-Options 等安全头配置完整
- 所有敏感 API 均有速率限制
- 文件上传实现了 MIME 白名单 + 魔术字节二次校验
- 数据库操作全部使用参数化查询，无 SQL 注入风险

发现 **1 项高危**、**6 项中危**、**5 项低危** 问题，建议按优先级修复。

---

## 🔴 高危问题 (High)

### H-01: Next.js 版本存在已知高危漏洞 (react2shell CVE-2025-66478)

**Severity**: High (CVSS 可能 >= 9.0)  
**Rule ID**: NEXT-SUPPLY-001  
**Location**: [package.json](file:///c:/Users/Brion/Desktop/my-blog/package.json#L19)

**Evidence**:
```json
{
  "next": "14.2.5"
}
```

**Impact**:  
根据安全规范文档，以下版本修复了 react2shell (CVE-2025-66478) 漏洞：
- 15.0.5, 15.1.9, 15.2.6, 15.3.6, 15.4.8, 15.5.7, 16.0.7

当前使用的 14.2.5 低于所有修复版本，可能受到该 RCE 漏洞影响。攻击者可能通过精心构造的 Server Components / Server Actions 触发远程代码执行。

**Fix**:
1. 紧急升级到 Next.js 14.x 的最新安全补丁版本（如果 14 线有 backport），或升级到 15.0.5+/16.0.7+
2. 在 CI 中添加 `npm audit` 检查步骤
3. 配置 GitHub Dependabot 定期扫描依赖漏洞

**Mitigation**: Cloudflare WAF 规则可临时拦截可疑的 RSC payload，但不能替代升级。

---

### H-02: 密码登录使用明文比较，无哈希保护

**Severity**: High  
**Rule ID**: NEXT-AUTH-001 / NEXT-SECRETS-001  
**Location**: [lib/auth.ts](file:///c:/Users/Brion/Desktop/my-blog/lib/auth.ts#L138-L155)

**Evidence**:
```typescript
const DEFAULT_PASSWORD = "Vvv125873Brion";
const PASSWORD_IS_SET = !!AUTH_PASSWORD_ENV;
const PASSWORD = AUTH_PASSWORD_ENV || DEFAULT_PASSWORD;

export function verifyPassword(pw: string): boolean {
  if (!PASSWORD_IS_SET) return false;
  return pw === PASSWORD;  // 明文直接比较
}
```

**Impact**:
1. 当 AUTH_PASSWORD 环境变量值意外泄露（日志、调试信息、运维人员截屏），密码可直接被用于登录，无需任何破解
2. 即使密码校验逻辑本身安全（`PASSWORD_IS_SET=false` 时直接拒绝），硬编码的默认密码 `Vvv125873Brion` 仍出现在源代码中，违反 "Secrets MUST NOT be committed" 原则
3. 未来如果代码改动导致 `PASSWORD_IS_SET` 逻辑变化，默认密码可能意外激活

**Fix**:
1. **移除硬编码默认密码**：将 `DEFAULT_PASSWORD` 删除，`PASSWORD` 仅取环境变量
2. 环境变量中存储的密码应改为 bcrypt/argon2 哈希值：
   ```bash
   # 生成哈希
   node -e "const bc=require('bcrypt');console.log(bc.hashSync('你的密码',12))"
   ```
3. verifyPassword 改为：
   ```typescript
   import bcrypt from 'bcryptjs'; // Edge 兼容
   export async function verifyPassword(pw: string): Promise<boolean> {
     if (!AUTH_PASSWORD_ENV) return false;
     return bcrypt.compare(pw, AUTH_PASSWORD_ENV);
   }
   ```
4. `/api/login/route.ts` 同步改为 `await verifyCreatorPassword(...)`

**Note**: bcryptjs 是纯 JS 实现，兼容 Cloudflare Edge Runtime。如果担心 bcrypt 在 Edge 上的性能，可用 `@node-rs/bcrypt` 的 wasm 版本或简化为 SHA-256+HMAC+salt（已比明文好得多）。

---

## 🟠 中危问题 (Medium)

### M-01: 速率限制为单实例内存级别，Cloudflare 多实例部署下全局失效

**Severity**: Medium  
**Rule ID**: NEXT-DOS-001  
**Location**: [lib/rate-limit.ts](file:///c:/Users/Brion/Desktop/my-blog/lib/rate-limit.ts#L1-L97)

**Evidence**:
```typescript
const stores = new Map<string, Map<string, RateLimitEntry>>();
// 注意：这是 per-instance 的限制，多实例部署下不是全局严格限制
```

**Impact**:
Cloudflare Pages 在生产环境会自动横向扩展到多个边缘实例。当前速率限制使用 `globalThis` 内的 `Map`，每个请求可能落到不同实例，攻击者可通过分散请求到大量 IP 或利用多实例绕过限制。例如：
- 登录 API 的 5 次/10 分钟限制可能变成 5 × N 次/10 分钟（N 为实例数）
- 上传、发布、留言等端点同样被放大

**Fix**:
1. **优先方案**：使用 Cloudflare 原生 Rate Limiting 产品（WAF 面板配置），在基础设施层提供全局限制
2. **替代方案**：将速率限制存储迁移到 Cloudflare KV，实现跨实例共享：
   ```typescript
   // 使用 KV 存储计数
   const count = await env.RATE_LIMIT_KV.get(`${store}:${key}`);
   ```
3. 在 Dashboard 中为以下路径配置 Cloudflare Rate Limiting Rules：
   - `/api/login` (POST): 严格限制
   - `/api/contact` (POST): 中等限制
   - `/api/upload` (POST): 严格限制
   - `/api/admin/*`: 严格限制

---

### M-02: CSP 允许 `unsafe-inline`，削弱 XSS 防护

**Severity**: Medium  
**Rule ID**: NEXT-CSP-001  
**Location**: [next.config.mjs](file:///c:/Users/Brion/Desktop/my-blog/next.config.mjs#L45-L61)

**Evidence**:
```javascript
const cspHeader = [
  "script-src 'self' 'unsafe-inline' https://www.youtube.com https://player.vimeo.com",
  "style-src 'self' 'unsafe-inline'",
  // ...
];
```

**Impact**:
- `script-src 'unsafe-inline'` 允许内联脚本执行，基本抵消了 CSP 对存储型 XSS 和反射型 XSS 的防护效果
- 如果评论区 / 文章内容中存在任何未经过滤的用户 HTML，XSS 可直接执行
- Next.js 在 production build 下实际需要的内联脚本很少（主要是 hydration 启动脚本）

**Fix**:
1. 使用 CSP nonce 方案替代 `unsafe-inline`：
   ```typescript
   // middleware.ts 中生成 nonce 并注入 header
   const nonce = crypto.randomUUID();
   csp = csp.replace("'unsafe-inline'", `'nonce-${nonce}'`);
   ```
2. 在 `<Script>` 和内联 `<script>` 标签上添加 `nonce={nonce}`
3. 先以 `Content-Security-Policy-Report-Only` 模式运行 1-2 周收集违规日志，确认无 breakage 后切换为 enforce 模式
4. 如果 nonce 改造工作量大，至少移除 script-src 的 `unsafe-inline`，Next.js 14 production 模式下通常仍可正常运行（可先用 report-only 验证）

---

### M-03: 状态变更 Cookie 认证端点缺乏显式 CSRF 保护

**Severity**: Medium  
**Rule ID**: NEXT-CSRF-001  
**Location**: 
- [app/api/login/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/login/route.ts) (POST)
- [app/api/logout/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/logout/route.ts) (POST)
- [app/api/upload/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/upload/route.ts) (POST)
- [app/api/admin/works/[id]/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/admin/works/%5Bid%5D/route.ts) (PATCH/DELETE)

**Impact**:
- 所有状态变更端点依赖 Cookie 进行认证
- `SameSite=Lax` 提供了基础防护，但不是充分条件：
  - Lax 允许跨站顶级导航的 GET 请求携带 Cookie（如果改造成 GET 状态变更则有风险）
  - 某些旧浏览器 / 特殊场景（302 跳转链）中 SameSite 行为可能有差异
- 项目目前没有对 POST/PATCH/DELETE 请求做 Origin/Referer 校验或 CSRF Token 校验

**Fix**:
1. 在所有敏感状态变更端点添加 Origin 白名单校验：
   ```typescript
   const ALLOWED_ORIGINS = new Set([
     'https://www.bfbrion.top',
     'http://localhost:3000'
   ]);
   const origin = req.headers.get('origin');
   if (origin && !ALLOWED_ORIGINS.has(origin)) {
     return NextResponse.json({ error: 'Invalid origin' }, { status: 403 });
   }
   ```
2. 或者实施 CSRF Token：在页面渲染时生成 token 存入 cookie（HttpOnly=false），提交时在 `X-CSRF-Token` header 中携带，服务端比对

**Recommendation**: Origin 白名单校验实现成本最低，配合 SameSite=Lax 已提供足够防护。

---

### M-04: `/api/contact` GET 端点公开暴露所有留言（含隐私信息）

**Severity**: Medium  
**Rule ID**: NEXT-AUTH-001  
**Location**: [app/api/contact/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/contact/route.ts#L15-L17)

**Evidence**:
```typescript
export async function GET() {
  return NextResponse.json({ messages: await getMessages() });
}
```

**Impact**:
- 任何人（未登录、非白名单）都可通过 `GET /api/contact` 读取全部历史留言
- 留言可能包含用户昵称、联系方式（邮箱/QQ/微信）、留言正文等隐私信息
- 可被爬虫批量采集用于垃圾营销或社工
- 目前 Navbar 的 作品管理 / ManageMessages 页面虽然不向非白名单展示，但 API 本身未加保护（前端隐藏 ≠ 安全）

**Fix**:
```typescript
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  if (!isOwner(session)) {
    return NextResponse.json({ error: '无权限' }, { status: 403 });
  }
  return NextResponse.json({ messages: await getMessages() });
}
```

同时检查 [app/api/contact/reply/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/contact/reply/route.ts) 和 [app/api/contact/[id]/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/contact/%5Bid%5D/route.ts) 是否也需要同样的保护。

---

### M-05: 评论内容缺乏长度上限校验，有存储膨胀和超长 XSS payload 风险

**Severity**: Medium  
**Rule ID**: NEXT-INPUT-001  
**Location**: [app/api/works/[id]/comments/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/works/%5Bid%5D/comments/route.ts#L55-L58)

**Evidence**:
```typescript
const content = String(body.content || "").trim();
if (!content) {
  return NextResponse.json({ error: "评论内容不能为空" }, { status: 400 });
}
// ⚠️ 没有最大长度检查！直接入库！
```

对比 [lib/validation.ts](file:///c:/Users/Brion/Desktop/my-blog/lib/validation.ts#L13-L15) 中 replySchema 的良好实践：
```typescript
export const replySchema = z.object({
  content: z.string().min(1, "回复内容不能为空").max(5000, "回复内容最长 5000 字符"),
});
```

**Impact**:
1. 攻击者可发送 10MB 级别的 JSON body 作为评论，耗尽 D1 数据库存储空间（免费版 D1 有 5GB 限制）
2. 超长评论内容在渲染时可能触发前端性能问题（Reconciliation 变慢）或被用于绕过某些基于正则长度的 XSS 过滤
3. Next.js 默认 body parser 大小限制可能为 1MB / 4MB，但仍应在业务层收紧

**Fix**:
参照 contactSchema / replySchema 的模式，添加评论校验：
```typescript
// 在 lib/validation.ts 中新增
export const commentSchema = z.object({
  content: z.string().min(1, "评论内容不能为空").max(2000, "评论最长 2000 字符"),
});

// 在 comments route.ts 中使用
const parsed = commentSchema.safeParse(body);
if (!parsed.success) return NextResponse.json({ error: ... }, { status: 400 });
```

---

### M-06: OAuth callback 动态使用 `req.nextUrl.origin` 构造 redirect_uri，存在 Host 头注入风险

**Severity**: Medium  
**Rule ID**: NEXT-HOST-001  
**Location**:
- [app/api/auth/github/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/auth/github/route.ts#L15-L16)
- [app/api/auth/gitee/callback/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/auth/gitee/callback/route.ts#L33-L34)

**Evidence**:
```typescript
const origin = req.nextUrl.origin;
const redirectUri = `${origin}/api/auth/gitee/callback`;
```

**Impact**:
1. OAuth 规范要求 redirect_uri 与注册时完全一致。如果 Cloudflare 代理配置不当，允许 `X-Forwarded-Host` 覆盖 Host，则构造出的 redirect_uri 会与 Gitee/GitHub 注册值不匹配，**导致 OAuth 流程直接失败**
2. 项目约束文档明确要求：**Gitee OAuth callback 必须精确等于 `https://www.bfbrion.top/api/auth/gitee/callback`**。动态构造在某些场景下可能生成 `https://bfbrion.top/...`（缺少 www）导致认证失败
3. 虽然 Gitee/GitHub 服务端会校验 redirect_uri 不会泄露 code 给攻击者域名，但本项目自己的 next.config 已经配置了 `bfbrion.top → www.bfbrion.top` 的重定向，双重机制可能造成回调循环

**Fix**:
将 OAuth 回调地址改为从固定环境变量读取，或直接硬编码规范值（推荐环境变量方式，便于本地 dev 切换）：

```typescript
// 方案 A：环境变量
const baseUrl = process.env.APP_ORIGIN || req.nextUrl.origin;
const redirectUri = `${baseUrl}/api/auth/github/callback`;

// 方案 B：域名白名单 + 固定规范值（生产强制）
const CANONICAL_HOSTS = new Set(['www.bfbrion.top', 'localhost:3000']);
const origin = CANONICAL_HOSTS.has(req.nextUrl.host) 
  ? req.nextUrl.origin 
  : 'https://www.bfbrion.top';
```

同时在 Cloudflare Dashboard 的 Environment Variables 中添加：
- `APP_ORIGIN=https://www.bfbrion.top`

---

## 🟡 低危问题 (Low)

### L-01: 评论 ID 使用 `Math.random()` 而非 CSPRNG

**Severity**: Low  
**Rule ID**: NEXT-SECRETS-001 相关  
**Location**: [lib/engagement.ts](file:///c:/Users/Brion/Desktop/my-blog/lib/engagement.ts#L147)

**Evidence**:
```typescript
id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
```

**Impact**:
- `Math.random()` 不是密码学安全的随机数，可能被推测
- 评论 ID 如果被用于敏感操作（如删除评论 API 的鉴权），可被攻击者伪造
- 目前项目中评论没有删除/修改 API，风险较低

**Fix**:
```typescript
// 使用 Web Crypto API（Edge Runtime 兼容）
const secureRandom = () => {
  const arr = new Uint8Array(4);
  crypto.getRandomValues(arr);
  return Array.from(arr).map(b => b.toString(36).padStart(2, '0')).join('');
};
id: `c-${Date.now().toString(36)}-${secureRandom()}`,
```

---

### L-02: `ALLOWED_USERNAMES` wrangler.jsonc 中留空，部署后可能全量回退到硬编码值

**Severity**: Low  
**Rule ID**: NEXT-AUTHZ-001  
**Location**: [wrangler.jsonc](file:///c:/Users/Brion/Desktop/my-blog/wrangler.jsonc#L34-L38)

**Evidence**:
```jsonc
"vars": {
  "ALLOWED_USERNAMES": "",   // ⚠️ 空字符串
  ...
}
```

联动代码 [lib/auth.ts](file:///c:/Users/Brion/Desktop/my-blog/lib/auth.ts#L52-L64)：
```typescript
export function getOwnerUsernames(): Set<string> {
  const raw = process.env.ALLOWED_USERNAMES?.trim();
  if (raw) { /* 使用配置 */ }
  return new Set(["Vvv1940905115", "dataspac"]);  // 回退到硬编码
}
```

**Impact**:
- 如果 Cloudflare Dashboard 的 Environment Variables 中也没有正确配置 `ALLOWED_USERNAMES`，系统会静默回退到源代码硬编码的两个账号
- 如果未来需要新增/移除白名单成员，操作人员修改了 wrangler.jsonc 中的 `ALLOWED_USERNAMES` 但 Dashboard 覆盖了它，会造成预期与实际不一致

**Fix**:
1. 完全删除 wrangler.jsonc 中的 `ALLOWED_USERNAMES` 行（因为注释已说明敏感变量不应在此配置）
2. 文档化：白名单只通过 Cloudflare Dashboard 的 Encrypted Environment Variable 配置
3. 可选：移除回退硬编码，如果 ALLOWED_USERNAMES 为空直接返回空 Set（同时确保你的两个账号在 Dashboard 中配置了）

---

### L-03: OAuth state cookie 和 VISITOR cookie 缺少 `path` 作用域精细化

**Severity**: Low  
**Rule ID**: NEXT-SESS-001  
**Locations**:
- [app/api/auth/github/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/auth/github/route.ts#L32-L38)
- [app/api/auth/gitee/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/auth/gitee/route.ts#L30-L36)
- [app/api/auth/github/callback/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/auth/github/callback/route.ts#L92-L98)

**Current**:
```typescript
// oauth_state (有效期 300s)
path: "/",   // 全站范围

// myblog_visitor (有效期 7 天)
path: "/",   // 全站范围
```

**Impact**:
- `oauth_state` cookie 只需要在 `/api/auth/*` 路径下可读，当前全站携带浪费带宽
- 如果未来部署多个子应用在同域下，cookie 会互相干扰
- 风险低，仅为最佳实践问题

**Fix**:
```typescript
// oauth_state 仅在回调路径可读
res.cookies.set("oauth_state", state, {
  httpOnly: true, secure: true, sameSite: "lax",
  path: "/api/auth/",  // 收紧作用域
  maxAge: 300,
});
```

---

### L-04: `admin works [id] PATCH` 允许的字段列表中包含 `status`，但没有对状态值枚举进行校验

**Severity**: Low  
**Rule ID**: NEXT-INPUT-001  
**Location**: [app/api/admin/works/[id]/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/admin/works/%5Bid%5D/route.ts#L48-L61)

**Evidence**:
```typescript
const allowedKeys = [
  "title", "description", ..., "status", ...
];
// allowedKeys 存在即透传给 DB，无校验
for (const key of allowedKeys) {
  if (key in body) partial[key] = body[key];
}
```

**Impact**:
- 攻击者（拿到 admin cookie 的情况下）可以写入任意字符串作为 `status`，例如 `'deleted'`, `'pending'`, `"' OR 1=1 --"` 等
- 虽然 D1 使用参数化查询避免了 SQL 注入，但业务逻辑可能因为未知状态值而 bug
- 当前只影响到作品管理内部 API，所以风险低

**Fix**:
```typescript
// 对 status 单独校验
const VALID_STATUSES = new Set(['published', 'draft', 'unpublished']);
if ('status' in body) {
  if (!VALID_STATUSES.has(String(body.status))) {
    return NextResponse.json({ error: '非法的 status 值' }, { status: 400 });
  }
}
```

---

### L-05: `/api/me` 端点返回的数据缺少 `Cache-Control: no-store`

**Severity**: Low  
**Rule ID**: NEXT-CACHE-001  
**Location**: [app/api/me/route.ts](file:///c:/Users/Brion/Desktop/my-blog/app/api/me/route.ts#L6-L21)

**Evidence**:
```typescript
export async function GET(req: NextRequest) {
  const session = await getSession(req);
  return NextResponse.json({
    creator: session.creator,
    visitor: session.visitor ? { login, email, avatar, ... } : null,
  });
  // ⚠️ 未设置 Cache-Control
}
```

**Impact**:
- `/api/me` 返回用户特定的敏感信息（登录状态、邮箱、头像 URL）
- 如果中间有共享缓存（CDN 边缘缓存、反向代理）意外缓存了响应，可能导致 A 用户看到 B 用户的信息
- Next.js Route Handlers 默认不缓存 GET，但加上显式的 `Cache-Control` 是防御性编程最佳实践

**Fix**:
```typescript
return NextResponse.json(payload, {
  headers: { 'Cache-Control': 'no-store, private, max-age=0' },
});
```

对 `/api/admin/*` 所有 GET 端点也同样应用此头部。

---

## ✅ 安全强项 (Good Practices)

以下是项目中做得**非常好**的地方，值得保持：

1. **三层授权防护**：中间件 matcher + API 二次校验 + 前端隐藏，符合"纵深防御"原则
2. **Cookie 安全**：所有认证 Cookie 都设置了 `HttpOnly=true`, `Secure=true`, `SameSite=Lax`，且 maxAge 有限（7 天 / 5 分钟）
3. **OAuth 安全**：
   - state 参数 + Cookie 对比，防 CSRF
   - GitHub 强制 `prompt=consent`，Gitee 不传 scope 强制每次授权页
   - scope 最小化（仅 `read:user user:email` / `user_info`）
4. **会话 Cookie 内容最小化**：仅存 `login` 和 `provider`，不存 access_token / 邮箱等冗余数据
5. **HMAC 签名 Cookie**：使用 Web Crypto API + timingSafeEqual 防篡改与时序攻击，正确实现
6. **AUTH_SECRET 强校验**：生产环境必须 >= 32 字符，否则直接启动失败；开发环境用随机值回退
7. **输入验证**：contactSchema、replySchema、workSchema 使用 Zod 提供了类型 + 长度双重校验
8. **D1 SQL 全部参数化**：所有 INSERT/UPDATE/DELETE/SELECT 使用 `?1` 占位符和 `.bind()`，没有 SQL 注入漏洞
9. **文件上传安全**：
   - 仅允许图片/视频 MIME 白名单
   - 魔术字节二次校验 `verifyMagicBytes()` 对抗伪造 Content-Type
   - 大小限制（300MB 视频 / 20MB 图片）
   - 文件名使用 `crypto.randomUUID()` 重命名，避免路径遍历/覆盖
10. **安全头配置完整**：
    - CSP: default-src 'self', frame-ancestors 'none', object-src 'none', upgrade-insecure-requests, block-all-mixed-content
    - HSTS: 2 年 + includeSubDomains + preload
    - X-Frame-Options: DENY
    - X-Content-Type-Options: nosniff
    - COOP/COEP/CORP 三位一体隔离
    - Permissions-Policy 禁用相机/麦克风/地理定位
    - X-DNS-Prefetch-Control: off + X-WebKit-CSP（符合项目特殊要求）
11. **速率限制覆盖面广**：登录、发布、上传、留言、点赞、评论、管理 API 全部有独立 rate limit 配置
12. **环境变量管理**：wrangler.jsonc 注释明确要求敏感变量走 Dashboard 加密变量，`.env.example` 提供完整模板，`.gitignore` 忽略 `.env*`

---

## 🎯 修复优先级推荐

| 优先级 | 问题 ID | 预计修复工时 | 风险降低 |
|--------|---------|------------|---------|
| P0 (今日) | H-01 Next.js 升级 | 2-4 小时 | 🔴 极高 (RCE 风险) |
| P1 (本周) | H-02 密码明文比较 | 1 小时 | 🔴 高 |
| P1 (本周) | M-04 /api/contact 鉴权 | 15 分钟 | 🟠 高 |
| P1 (本周) | M-05 评论长度校验 | 15 分钟 | 🟠 中高 |
| P2 (本月) | M-01 全局速率限制 | 1-2 小时（配置 Cloudflare WAF 即可） | 🟠 中 |
| P2 (本月) | M-03 CSRF Origin 校验 | 1 小时 | 🟠 中 |
| P2 (本月) | M-06 OAuth callback 固定域名 | 30 分钟 | 🟠 中（防故障） |
| P3 (有空就做) | M-02 CSP 去掉 unsafe-inline | 4-8 小时 | 🟠 中（防 XSS） |
| P3 | L-01 ~ L-05 | 合计 2 小时 | 🟡 低 |

---

## 📝 额外建议 (Beyond Findings)

1. **日志脱敏审计**：在 `contact`, `login`, `auth/callback` 等端点中注意避免 `console.log` 打印完整 body / cookie / Authorization header。当前代码仅打印错误对象，风险低。
2. **添加安全.txt (security.txt)**：在 `public/.well-known/security.txt` 中披露安全联系邮箱，便于白帽提交漏洞（RFC 9116 标准）。
3. **定期轮换密钥**：
   - `AUTH_SECRET` 每 6 个月轮换一次（会让所有用户重新登录一次，副作用可控）
   - OAuth Client Secret 如果发现泄露或员工离职要立即轮换
4. **部署后验证清单**：上线后用 `curl -I https://www.bfbrion.top` 验证所有安全头生效，特别是：
   ```bash
   curl -sI https://www.bfbrion.top | grep -iE 'content-security-policy|strict-transport|x-frame-options|permissions-policy'
   ```
5. **HSTS Preload 提交**：当前 HSTS 配置了 `preload` 指令，可到 https://hstspreload.org/ 提交域名，获得浏览器内置的 HTTPS 强制保护。

---

**报告结束**
