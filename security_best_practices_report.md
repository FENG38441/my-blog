# 全站安全评估报告 v3（2026-09-28 终版 · 全面评估）

**审查日期**: 2026-09-28（v3 终版：全面复扫 + 全部可代码化修复已落地并逐项验证；R-N2 已于同日补修；取代 v2）
**技术栈**: Next.js 15.5.18 (App Router) + TypeScript + Cloudflare Workers (OpenNext) + D1 + R2
**生产域名**: bfbrion.top / www.bfbrion.top（GitHub 私有仓库）
**依赖版本核验**: next ^15.5.18 ≥ 15.5.7，已含 react2shell（CVE-2025-66478）修复 ✅；zod ^4.4.3、@opennextjs/cloudflare ^1.20.6

---

## 一、执行摘要

本报告基于 2026-09-28 的**全站逐文件、逐路由审查**（认证链路、OAuth 四路由、全部 30+ API 路由、后台页面守卫、上传与 R2 存储、D1 数据层、feed.xml/sitemap、middleware、安全响应头、XSS 注入面、敏感信息、依赖版本），并覆盖随后落地的全部修复验证。

**最终状态：**

| 维度 | 结论 |
|------|------|
| 🔴 高危可利用项 | **0**（R-H1 已修复：`GET /api/contact` 已加创作者守卫） |
| 🟠 中危 | **0 未处理**（R-N1 已修复：草稿/下架作品不再公开展示；R-M2/R-M3 为择期加固项） |
| 🟡 低危 | **0 项待修**；1 项待用户操作（R-L4 邮箱改 secret） |
| ✅ 累计修复 | **15 项**（R-H1、R-M1、R-M4~M8、R-N1、R-N2、R-L1~L3、L5、L7、R-H3），全部 `tsc` 通过 |
| ⬜ 唯一高优先级事项 | **GitHub/Gitee 平台侧开启 2FA**（用户操作，零代码成本，收益最大） |

**整体评价**：安全基线**良好**。OAuth state 防 CSRF、三层后台守卫、SQL 全参数化、魔术字节上传校验、SVG 强制下载、全套安全响应头、XSS 面干净、会话支持纪元吊销与密钥平滑轮换。应用层无已知可直接利用的漏洞；剩余风险集中在**平台账号本身**（无 2FA）与两项择期加固。

---

## 二、核心问题解答：什么人能进入创作者后台（/mgmt-7f3a-9b2c）？

**答案：只有 `ALLOWED_USERNAMES` 白名单内的 GitHub/Gitee 账号本人可以进入。当前 = `Vvv1940905115` 和 `dataspac` 两个账号。必须同时满足以下四个条件（AND 关系）：**

| # | 条件 | 证据位置 |
|---|------|----------|
| 1 | 用户名在白名单 `ALLOWED_USERNAMES` 中；生产环境若未设置该变量则白名单为**空集，任何人（包括你自己）都无法进入** | [wrangler.jsonc](wrangler.jsonc) vars、[lib/auth.ts#L71-L90](lib/auth.ts#L71-L90) `getOwnerUsernames()`（生产缺失 → 空集 + console 告警） |
| 2 | 通过**真实 GitHub/Gitee OAuth 登录**——服务端用 code 换 access_token 后向官方 API 核实身份，前端无法伪造；流程含 `state` Cookie 防 CSRF（httpOnly/secure/lax，300s 有效，不符即拒并审计） | [github/callback](app/api/auth/github/callback/route.ts)、[gitee/callback](app/api/auth/gitee/callback/route.ts)、[github/route.ts](app/api/auth/github/route.ts) |
| 3 | 持有 `AUTH_SECRET` HMAC-SHA256 签名的 `myblog_visitor` Cookie，并通过**三重校验**：签名正确（`timingSafeEqual` 常量时间比较）+ `exp` 未过期（创作者 **24 小时**，普通访客 7 天）+ `ep` 纪元等于当前 `SESSION_EPOCH` | [lib/auth.ts](lib/auth.ts) `verifyVisitor()` / `createVisitorCookie()` |
| 4 | 通过**三层守卫**：① middleware `ADMIN_ROUTES`（`/mgmt-7f3a-9b2c`、`/api/admin`、`/publish`，页面 redirect 首页、API 403）→ ② mgmt layout 服务端 `isOwner`（各子页如 followers/analytics 另有独立守卫）→ ③ 全部后台/写 API 内部 `getSession() + requireOwner()` 403 | [middleware.ts](middleware.ts)、[mgmt layout](app/mgmt-7f3a-9b2c/layout.tsx#L23-L24)、app/api/admin/* 全部路由 |

**没有其他入口**：无密码登录、无注册通道、无 API Key。普通访客完成 OAuth 后也只能浏览、评论、点赞、私信、留言；所有后台页面与写 API 一律 403/redirect。含访客联系方式的留言读取接口（`GET /api/contact`）同样仅限创作者（R-H1 ✅）。

**三条现实的风险路径（间接进入方式）：**

- **a) GitHub/Gitee 平台账号被盗** → 直接进后台（MFA 已按需求移除，OAuth 白名单身份是唯一门禁，**无应用层第二因素**）。缓解：**立即在平台侧开启强 2FA**；已上线的创作者登录邮件提醒（R-M8 ✅）用于发现异常登录
- **b) `AUTH_SECRET` 泄露** → 可离线伪造任意白名单会话。缓解：secrets 走 `wrangler secret put` 不入库不入仓（[.gitignore](.gitignore) 覆盖 `.env*`/`.dev.vars`/密钥文件）；支持 `AUTH_SECRET_PREVIOUS` 平滑轮换（R-H3 ✅）
- **c) 登录 Cookie 被盗** → 窗口仅 **24 小时**。缓解：Cookie httpOnly+secure 防 JS 读取、全站无已知 XSS sink；异常时**调大 `SESSION_EPOCH` 一次性吊销全部会话**（R-M1 ✅）；闲置 15 分钟自动登出

---

## 三、待办事项（按优先级）

### P0 · R-H2: 单因素认证——后台门禁仅剩 OAuth 白名单身份（架构性）

**Severity**: High（架构性，非可利用漏洞）
**一句话影响**: GitHub/Gitee 平台账号被盗 = 后台沦陷，无应用层第二因素。
**Location**: [lib/security.ts](lib/security.ts)（MFA/TOTP 已按需求移除）

**行动**：① **立即在 GitHub/Gitee 平台侧开启强 2FA**（App/TOTP + 恢复码）⬜ 待用户操作；② 如需应用层第二因素，可对白名单账号单独恢复 TOTP；③ 已配套落地：24h 会话 + 纪元吊销（R-M1 ✅）、登录邮件提醒（R-M8 ✅）。

### P1 · R-M5①: 核对线上 APP_ORIGIN 与 OAuth 回调域名一致性 ✅ 已核对（2026-09-28）

代码侧 redirect_uri 已固定为 `APP_ORIGIN`（R-M5 ✅，[github/route.ts](app/api/auth/github/route.ts)）。Workers 已部署上线（Version `00eea992`），部署日志确认线上 env `APP_ORIGIN = "https://www.bfbrion.top"`，自定义域名 `bfbrion.top` / `www.bfbrion.top` 均绑定成功；线上首页 canonical/JSON-LD 实测均为 `https://www.bfbrion.top`，apex 308 跳转 www 一致。**用户侧待办**：GitHub/Gitee 应用后台的回调域名需与之一致（随 R-H2 平台 2FA 一并检查）。

### P2 · R-M2 / R-M3: 两项择期加固 ⏸

- **R-M2**：[lib/rate-limit.ts](lib/rate-limit.ts) 为 per-instance 内存限速，单实例部署下有效；扩容后改用 Cloudflare 面板 Rate Limiting Rules 或 Durable Objects
- **R-M3**：[next.config.mjs](next.config.mjs) CSP `script-src 'self' 'unsafe-inline'`（兼容 Next.js 内联引导）；路径：先上 CSP Report-Only 收集违规 → nonce/hash 迁移

### P3 · R-L4: 个人邮箱明文 ⏸ 需用户操作

[wrangler.jsonc](wrangler.jsonc) vars 中 `MAIL_TO` 明文入库（非 secret），[lib/mail.ts#L77](lib/mail.ts#L77)、[#L105](lib/mail.ts#L105)、[#L203](lib/mail.ts#L203) 有同值硬编码 fallback。当前为私有仓库，泄露面低。建议改 `wrangler secret put MAIL_TO` 并移除代码内 fallback。

---

## 四、已修复项验证矩阵（15 项，本次逐一核验在位）

| 编号 | 修复内容 | 复扫证据 | 状态 |
|------|----------|----------|------|
| R-H1 | `GET /api/contact` 加 requireOwner（留言含访客 PII） | [app/api/contact/route.ts#L17-L24](app/api/contact/route.ts#L17-L24)；GET 唯一潜在消费方 ManageMessages 组件当前未被任何页面引用，零回归 | ✅ |
| R-N1 | 公开读取函数统一过滤 `status="published"`（13 个函数 + 评论墙 SQL），草稿/下架不再公开展示；管理端保持全量 | [lib/data.ts#L382-L385](lib/data.ts#L382-L385) `isPublished` + 全系过滤；[lib/engagement.ts#L559](lib/engagement.ts#L559) `WHERE w.status='published'`；admin 评论回退改用 `getUserWorksAsync` | ✅ |
| R-N2 | works PATCH 值校验（`workPatchSchema`：9 字段类型/长度上限，未知键拒绝） | [lib/validation.ts#L40-L53](lib/validation.ts#L40-L53)、[app/api/works/[id]/route.ts#L26-L34](app/api/works/[id]/route.ts#L26-L34)；唯一前端消费方 ManageClient 仅传 `coverImage`，零回归 | ✅ |
| R-M1 | 创作者 Cookie 24h + `SESSION_EPOCH` 纪元吊销 + 双密钥轮换 | [lib/auth.ts](lib/auth.ts) L99-101 / `verifyVisitor` / `getSecrets` | ✅ |
| R-H3 | AUTH_SECRET ≥32 字节 fail-closed + 生产缺失抛错 + secrets 不入库 | [lib/auth.ts](lib/auth.ts) `getSecret`/`getOwnerUsernames`、[.gitignore](.gitignore) | ✅ |
| R-M4 | /r2 路径穿越防护（拒 `..`、`\`、前导 `/`；key 由 UUID 生成） | [lib/storage.ts#L151-L154](lib/storage.ts#L151-L154) | ✅ |
| R-M6 | SVG 强制 attachment 下载（防存储型 XSS） | [app/r2/[key]/route.ts#L86-L92](app/r2/[key]/route.ts#L86-L92) | ✅ |
| R-M5 | OAuth redirect_uri 固定 APP_ORIGIN（消除 Host 头注入） | [github/route.ts](app/api/auth/github/route.ts)、[gitee/route.ts](app/api/auth/gitee/route.ts) | ✅ |
| R-M7 | 评论/私信/留言长度上限（2000/2000/5000 等） | [lib/validation.ts](lib/validation.ts)、comments、[dm/send](app/api/dm/send/route.ts) | ✅ |
| R-M8 | 创作者登录邮件提醒（IP/国家/UA，HTML 全转义，失败不阻塞） | [lib/mail.ts#L220-L243](file:///d:/my-blog/lib/mail.ts#L220-L243) + 两个 OAuth callback | ✅ |
| R-L1 | crypto.randomUUID 评论 ID + admin status 枚举校验 | [lib/engagement.ts#L286](lib/engagement.ts#L286)、[#L320](lib/engagement.ts#L320)、[admin/works/[id]/route.ts#L61-L62](app/api/admin/works/[id]/route.ts#L61-L62) | ✅ |
| R-L2 | JSON-LD `<` 转义（`</script>` 逃逸防护） | [app/page.tsx:61](app/page.tsx#L61)、[articles/[slug]/page.tsx:78](app/works/articles/[slug]/page.tsx#L78) | ✅ |
| R-L3 | `/api/me` no-store + 字段最小化 | [app/api/me/route.ts](app/api/me/route.ts) | ✅ |
| R-L5 | dbg 调试路由创作者门禁 | [app/dbg/[which]/page.tsx](app/dbg/[which]/page.tsx) | ✅ |
| R-L7 | 生产空白名单兜底（空集 + 告警）+ dev 随机回退告警 | [lib/auth.ts](lib/auth.ts) `getOwnerUsernames` | ✅ |

---

## 五、复扫覆盖面与结论（本次评估依据）

1. **认证与会话**：[lib/auth.ts](lib/auth.ts)（HMAC 签名、exp/ep 校验、`timingSafeEqual`、双密钥、24h/7d 分级）、[middleware.ts](middleware.ts)（matcher + admin 文档 no-store + locale）、OAuth authorize/callback ×2（state 防 CSRF、固定 redirect_uri、白名单登录告警、审计日志）
2. **后台守卫**：admin 全 5 路由、mgmt layout 与各子页 `isOwner`、upload（requireOwner + 类型白名单 + 魔术字节 + 300MB/20MB + 5/60s + 审计）、contact GET/DELETE/reply、works POST/PATCH/DELETE —— 全部 403 守卫（PATCH 现含 zod 值校验，R-N2 ✅）
3. **公开读面**：works 系列（现含 status 过滤）、engagement（view 30/60s / like 登录+20/60s / comments 登录+5/60s / summary）、follow（登录+10/60s）/followers、users（字段最小化）、site/stats、dm 读取四端点（登录 + 参与方校验）、comments/latest、feed.xml（escapeXml + stripHtml）、sitemap（现含 status 过滤）、/login（纯 OAuth 按钮，无敏感面）
4. **数据层**：[lib/db.ts](lib/db.ts)、[lib/data.ts](lib/data.ts)、[lib/dm.ts](lib/dm.ts)、[lib/account.ts](lib/account.ts) —— SQL 全参数化（`?N` + `bind()`）、穿透防护、D1 schema `status NOT NULL DEFAULT 'published'`
5. **XSS 面**：dangerouslySetInnerHTML 仅 3 处（静态 anti-FOUC + 2 处已转义 JSON-LD）；eval/new Function/localStorage/document.write 全仓 grep 仅良性命中；react-markdown 无 raw HTML
6. **配置与敏感信息**：CSP/HSTS preload/COOP/CORP/COEP/XFO DENY/frame-ancestors 'none'/裸域重定向；`.gitignore` 覆盖 `.env*`、`.dev.vars`、密钥、数据文件；`NEXT_PUBLIC_*` 3 个均非敏感；secrets 走 `wrangler secret put`

**信息备注（无需修复）**：`eval("require")("fs")`（[lib/db.ts:26-27](lib/db.ts#L26-L27)、[lib/storage.ts:59](lib/storage.ts#L59)）为构建期打包兼容 hack，固定字符串无用户输入；邮件降级日志写 Workers 日志流（仅账号持有者可见）。

---

## 六、修复优先级总表

| 优先级 | 编号 | 内容 | 状态 |
|--------|------|------|------|
| **P0** | R-H2 | GitHub/Gitee 平台侧开启 2FA | ⬜ **待用户操作（当前唯一高优先级）** |
| P1 | R-M5① | 核对线上 APP_ORIGIN 与 OAuth 回调域名一致性 | ✅ 已核对（2026-09-28） |
| P2 | R-M2 | 面板级限速（多实例场景） | ⏸ 择期 |
| P2 | R-M3 | CSP Report-Only → 去 unsafe-inline | ⏸ 择期 |
| P3 | R-L4 | MAIL_TO 改 secret + 移除硬编码 fallback | ⏸ 需用户操作 |
| — | R-H1/R-N1/R-N2/R-M1/R-M4~M8/R-L1~L3/L5/L7/H3 | **15 项代码修复** | ✅ **全部修复并验证（2026-09-28）** |
