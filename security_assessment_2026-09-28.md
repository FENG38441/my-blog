# 创作者后台安全评估报告

> 评估对象：`D:\my-blog`（Cloudflare Workers + OpenNext，Next.js 15.5.18）  
> 评估时间：2026-09-28  
> 评估范围：移除后台二次验证（MFA/TOTP）后的后台访问控制、鉴权链路与残余风险  
> 结论先行：**后台当前是"单因素认证"——进入门槛完全等价于"白名单内的 GitHub/Gitee 账号 + AUTH_SECRET 不被泄露"。**



---

## 一、谁可以进入创作者后台？（核心问题）

进入后台必须**同时满足**以下三点（AND 关系）：

| # | 条件                                                                                    | 由谁保证                                                                                                                                               |
| - | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 | 通过 **GitHub 或 Gitee 的真实 OAuth 登录**，且身份由官方服务器核验                                        | `/api/auth/{github,gitee}/callback` 用 `code` 换 `access_token` 后，调 `api.github.com/user`（或 Gitee 等价接口）取 `login`；**该 `login` 来自官方 API，不接受前端输入，无法伪造** |
| 2 | 该 OAuth 账号的 `login` 在白名单 `ALLOWED_USERNAMES` 内                                        | 当前 `wrangler.jsonc` 配置 = **`Vvv1940905115, dataspac`**（两账号）                                                                                        |
| 3 | 持有由 `AUTH_SECRET` 签名的 `myblog_visitor` Cookie（httpOnly + secure + SameSite=Lax，7 天有效） | `createVisitorCookie()` 用 HMAC-SHA256 签名，服务端 `verifyVisitor()` 校验                                                                                  |

**明确能进入的人：**

- 仅 **`Vvv1940905115` 与 `dataspac` 这两个 GitHub/Gitee 账号的本人**（且账号未被盗、且 AUTH_SECRET 未泄露）。

**明确不能进入的人：**

- 未登录的访客 → middleware 直接 403 / 跳转登录。
- 白名单外的任意 GitHub/Gitee 用户（哪怕真实登录了）→ `creator=false`，所有后台页与写接口拒绝。
- 站点内的普通注册用户 / 粉丝 → 同样非白名单，无入口。
- 试图**伪造 Cookie** 的攻击者 → 无 `AUTH_SECRET` 无法生成合法 HMAC 签名，`verifyVisitor()` 直接判废。
- 普通用户之间（私信规则一致）→ 后端 `requireOwner` 二次校验拒绝一切非白名单写操作。

> ⚠️ 关键变化：MFA 移除前，进入门槛是"OAuth **+** 本站 TOTP 动态码（第二因素）"；移除后退回**单一因素**——只要条件 1+2+3 满足即可，不再需要任何动态码。

---

## 二、端到端鉴权链路

**登录流程**

```
/api/auth/github
  → 生成 oauth_state Cookie（5min, httpOnly, secure, Lax）
  → 302 到 GitHub 授权页
/api/auth/github/callback
  → 校验 state（防 CSRF）               ✅
  → code 换 access_token
  → 调 api.github.com/user 取真实 login ✅（身份来自官方，不可伪造）
  → upsert 进 users 表（打通私信/联系人）
  → 签发 myblog_visitor Cookie（HMAC 签名）
  → 写审计日志（IP/国家/设备）
```

**访问后台页面**

```
middleware.ts 匹配 /mgmt-7f3a-9b2c、/api/admin、/publish
  → 验 Cookie + getOwnerUsernames() 白名单
  → 非白名单：API 返回 403，页面 302 到 /
  → 白名单：layout.tsx 再调 isOwner() 二次确认
```

**后台写操作（纵深防御）**  
以下每个路由内部**各自再调 `requireOwner(session)`** 校验，不依赖 middleware：

- `app/api/works/route.ts`（发布作品）
- `app/api/works/[id]/route.ts`（更新/删除封面）
- `app/api/contact/reply/route.ts`（回复留言板）
- `app/api/upload/route.ts`（上传资源）
- `app/api/admin/audit|comments|works`（及 `[id]` 子路由）

> 注意：`/api/works`、`/api/upload`、`/api/contact/reply` **不在** middleware 匹配范围内，完全靠路由内 `requireOwner` 守卫。已逐一确认这些路由都正确调用了守卫，无遗漏。

---

## 三、保留下来的有效安全控制（做得好的地方）

| 控制             | 说明                                                                | 状态     |
| -------------- | ----------------------------------------------------------------- | ------ |
| 真实 OAuth 身份    | `login` 取自 GitHub/Gitee 官方 API，不接受用户输入                            | ✅ 强    |
| 白名单双重校验        | middleware + 每个写接口各校验一次                                           | ✅ 纵深防御 |
| Cookie 安全性     | httpOnly + secure + HMAC 签名 + 7 天                                 | ✅      |
| OAuth state 参数 | 登录回调校验 state，防 CSRF 劫持授权                                          | ✅      |
| 后台写接口 CSRF     | SameSite=Lax（跨站 POST 不带 Cookie）                                   | ✅ 基本缓解 |
| 审计日志           | 登录 IP/国家/设备 + 后台增删改全记录                                            | ✅      |
| 闲置自动登出         | 15 分钟无操作前端清 Cookie                                                | ✅（仅前端） |
| 唯一签发入口         | 全代码库仅 2 处 `createVisitorCookie`（两个 OAuth 回调），无密码登录路径可伪造白名单 Cookie | ✅      |

---

## 四、移除 MFA 后暴露的风险（重点）

| ID     | 等级   | 风险                                | 说明                                                                                                           |
| ------ | ---- | --------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| **R1** | 🔴 高 | **单因素认证**                         | 后台安全完全依赖 GitHub/Gitee 账号本身的安全。若站长账号被盗（弱密码 / 未开平台 2FA），攻击者可直入后台发帖、删评论、发邮件、上传文件。原 MFA 提供本站独立的第二因素，现已无。         |
| **R2** | 🔴 高 | **AUTH_SECRET 成为唯一根信任**           | Cookie 仅由 AUTH_SECRET 的 HMAC 签名保护。一旦该密钥泄露，攻击者可**伪造任意白名单 Cookie**，零第二因素直入后台。原 MFA 会在伪造 Cookie 之后再挡一道。         |
| **R3** | 🟠 中 | **Cookie 被盗即用，最长 7 天，无服务端吊销**     | `IdleLogout` 只清除**本地** Cookie，无法使已泄露的 Cookie 失效（无服务端会话表 / 黑名单）。XSS 或落盘泄露后，攻击者可冒用至 7 天期满。MFA 时期靠"定期重验"掩盖了此问题。 |
| **R4** | 🟠 中 | **无异常登录告警 / 主动拦截**                | 原 `login_attempts` 失败锁定随 MFA 移除而删除。OAuth 本身不可暴力破解，但**新设备 / 新国家 / 新 IP 登录无告警、无拦截**，只能事后在审计页被动查看。              |
| **R5** | 🟡 低 | **白名单含两个账号**                      | `dataspac` 与 `Vvv1940905115` 均可进后台，攻击面翻倍。若 `dataspac` 已不再使用，建议移出。                                            |
| **R6** | 🟡 低 | **users 表残留 `password_hash` 死字段** | 存量密码账号数据仍在，但**当前无任何密码登录入口**（唯一签发 Cookie 的路径是 OAuth 回调）。属冗余敏感字段，建议评估清理以防未来误接。                                 |

---

## 五、风险等级矩阵

| 风险                | 可能性          | 影响  | 现有缓解                          | 综合    |
| ----------------- | ------------ | --- | ----------------------------- | ----- |
| R1 单因素            | 中（取决于站长账号习惯） | 高   | 平台级 2FA（若开启）                  | **高** |
| R2 AUTH_SECRET 泄露 | 低（若妥善保管）     | 极高  | 无（泄露即沦陷）                      | **高** |
| R3 Cookie 被盗      | 低–中          | 中–高 | httpOnly 防 JS 读取、secure 防明文传输 | **中** |
| R4 无异常告警          | 中            | 中   | 审计日志（被动）                      | **中** |
| R5/R6             | 低            | 低   | —                             | **低** |

---

## 六、加固建议（按优先级）

### P0 — 必须做（补偿 MFA 缺失）

1. **给站长 GitHub/Gitee 账号开启平台级 2FA**（最重要）。这是本站 MFA 移除后最直接的等价补偿。
2. **轮换并妥善保管 `AUTH_SECRET`**（Cloudflare Dashboard → Variables and Secrets）。确认它未出现在仓库、CI 日志、`.dev.vars` 提交历史中；建议定期轮换。
3. 确认 `AUTH_SECRET` 与 `GITHUB_CLIENT_SECRET` / `GITEE_CLIENT_SECRET` 均为 **Secret 类型**（已通过 `wrangler secret put` 注入），未写入 `wrangler.jsonc`。

### P1 — 强烈建议

1. **引入服务端会话吊销**：登录时写 `sessions` 表（或短时效令牌），`IdleLogout` 改为使服务端会话失效，支持"全员下线"；可彻底解决 R3。
2. **异常登录告警**：新设备 / 新国家 / 新 IP 登录时在安全中心打标记并（可选）发邮件通知（审计页已有数据基础）。
3. **缩短 Cookie 有效期**（如 24h）+ 滑动刷新，降低 R3 窗口。

### P2 — 加固

1. 后台写接口增加 `Origin`/`Referer` 同源校验（CSRF 纵深，即便 SameSite=Lax 已缓解）。
2. 移出不再使用的 `dataspac` 白名单项（R5）。
3. 清理 `users.password_hash` 死字段（R6），避免未来误接密码登录。

---

## 七、验证清单（自测"谁能进、谁不能进"）

1. 用**白名单账号**（如 `Vvv1940905115`）OAuth 登录 → 访问 `/mgmt-7f3a-9b2c` → **应直接进入后台**。
2. 用**白名单外的真实 GitHub 账号**登录 → 访问 `/mgmt-7f3a-9b2c` → **应被重定向到 `/`**（middleware 拦截）。
3. 未登录直接 `curl https://<域名>/api/admin/works` → **应返回 403**。
4. 白名单外账号的 Cookie 直接 `curl -b "myblog_visitor=..." /api/works` → **应返回 403**（路由内 `requireOwner` 二次拦截）。
5. 直接访问旧地址 `/admin-verify`（已删除）→ **应 404**。
6. 抓包确认 `myblog_visitor` 响应头含 `HttpOnly; Secure; SameSite=Lax; Max-Age=604800`。
7. 篡改 Cookie 内容 → 服务端 `verifyVisitor()` 校验签名失败 → **拒绝**（可本地用错误签名试）。
8. 安全中心页（`/mgmt-7f3a-9b2c/security`）应能看到本次登录的 IP / 国家 / 设备审计记录。

---

## 八、总体结论

后台的**认证是充分的、授权是严格的**（白名单 + 双重校验 + 签名 Cookie），但 MFA 移除后**因素退化为单一**。

- 若 `Vvv1940905115` / `dataspac` 的 GitHub/Gitee 账号开启了平台 2FA，且 `AUTH_SECRET` 妥善保管未泄露 → **风险可控**，与"OAuth + 平台 2FA"的常规 SaaS 后台相当。
- 若任一白名单账号未开平台 2FA，或 `AUTH_SECRET` 管理松懈 → 风险显著上升，建议尽快落实 P0/P1 加固，或重新评估补回本站第二因素。

> 本报告中所有结论均基于代码静态审查（已逐一核对 `lib/auth.ts`、`lib/security.ts`、`middleware.ts`、`app/api/auth/*/callback`、`app/api/{works,upload,contact/reply,admin}/*`、`wrangler.jsonc`）。如需动态渗透测试，请按第七节清单在部署环境执行。
