#!/usr/bin/env node
/**
 * Cloudflare Pages Secrets 自动配置脚本
 * 
 * 使用方法:
 *   1. 获取 Cloudflare API Token: https://dash.cloudflare.com/profile/api-tokens
 *      - 创建 API Token，权限选择: "Edit" -> "Cloudflare Pages"
 *      - 复制生成的 Token（只显示一次）
 *   2. 设置环境变量:
 *      set CLOUDFLARE_API_TOKEN=你的token
 *   3. 运行脚本:
 *      node setup-secrets.mjs
 */

const CONFIG = {
  accountId: "0834dabf446ab616b8b98fe9368515db",
  projectName: "my-blog",
  
  secrets: {
    AUTH_SECRET: "1c78443db45629536196a9c2864afc0c6fba37bb1b16588d3c93e2a139bcba33",
    GITHUB_CLIENT_SECRET: "ccb809fe6cea3044769f77d446b72f5d3670b879",
    // GITEE_CLIENT_SECRET: "在此处填入您的 Gitee Client Secret",
  },
};

const API_BASE = "https://api.cloudflare.com/client/v4";

async function getPagesHeaders(apiToken) {
  return {
    "Authorization": `Bearer ${apiToken}`,
    "Content-Type": "application/json",
  };
}

async function listSecrets(apiToken) {
  const url = `${API_BASE}/accounts/${CONFIG.accountId}/pages/projects/${CONFIG.projectName}/secrets`;
  const res = await fetch(url, {
    method: "GET",
    headers: getPagesHeaders(apiToken),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`获取 Secrets 失败 (${res.status}): ${text}`);
  }
  const data = await res.json();
  return data.result?.secrets || [];
}

async function createOrUpdateSecret(apiToken, name, value) {
  const url = `${API_BASE}/accounts/${CONFIG.accountId}/pages/projects/${CONFIG.projectName}/secrets`;
  
  // 检查是否已存在
  const existing = await listSecrets(apiToken);
  const existingSecret = existing.find((s) => s.name === name);
  
  if (existingSecret) {
    console.log(`  ⏳  更新 Secret: ${name}`);
    const res = await fetch(`${url}/${name}`, {
      method: "PATCH",
      headers: getPagesHeaders(apiToken),
      body: JSON.stringify({
        project_id: existingSecret.project_id,
        value,
        type: "secret_text",
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`更新 ${name} 失败 (${res.status}): ${text}`);
    }
    console.log(`  ✅  Secret ${name} 更新成功`);
  } else {
    console.log(`  ➕  创建 Secret: ${name}`);
    const res = await fetch(url, {
      method: "POST",
      headers: getPagesHeaders(apiToken),
      body: JSON.stringify({
        name,
        value,
        type: "secret_text",
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`创建 ${name} 失败 (${res.status}): ${text}`);
    }
    console.log(`  ✅  Secret ${name} 创建成功`);
  }
}

async function triggerDeployment(apiToken) {
  const url = `${API_BASE}/accounts/${CONFIG.accountId}/pages/projects/${CONFIG.projectName}/deployments`;
  const res = await fetch(url, {
    method: "POST",
    headers: getPagesHeaders(apiToken),
    body: JSON.stringify({
      production_branch: true,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    console.log(`  ⚠️  触发部署失败 (${res.status}): ${text}`);
    console.log("  💡  请手动在 Cloudflare Dashboard 点击 Redeploy");
    return;
  }
  const data = await res.json();
  const deploymentId = data.result?.id;
  console.log(`  ✅  部署已触发，ID: ${deploymentId || "未知"}`);
  console.log(`  📍  请访问 https://dash.cloudflare.com/pages/${CONFIG.projectName} 查看部署状态`);
}

async function main() {
  console.log("🚀  Cloudflare Pages Secrets 配置工具");
  console.log("========================================\n");

  // 检查 API Token
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!apiToken) {
    console.log("❌  错误: 未设置 CLOUDFLARE_API_TOKEN 环境变量\n");
    console.log("📝  获取 API Token 步骤:");
    console.log("    1. 访问 https://dash.cloudflare.com/profile/api-tokens");
    console.log("    2. 点击 'Create Token'");
    console.log("    3. 选择 'Edit' 权限给 'Cloudflare Pages'");
    console.log("    4. 复制生成的 Token\n");
    console.log("🔧  然后在终端运行:");
    console.log("    Windows PowerShell:");
    console.log('      $env:CLOUDFLARE_API_TOKEN = "你的token"');
    console.log("    CMD:");
    console.log('      set CLOUDFLARE_API_TOKEN=你的token');
    console.log("    然后运行: node setup-secrets.mjs\n");
    process.exit(1);
  }

  // 检查必填配置
  const missingSecrets = Object.entries(CONFIG.secrets)
    .filter(([_, v]) => !v)
    .map(([k]) => k);
  
  if (missingSecrets.length > 0) {
    console.log(`⚠️  警告: 以下 Secrets 未配置值: ${missingSecrets.join(", ")}`);
    console.log("   请编辑脚本中的 CONFIG.secrets 部分\n");
    
    // 移除空值继续
    for (const key of missingSecrets) {
      delete CONFIG.secrets[key];
    }
  }

  // 验证账号
  console.log("🔍  正在验证 Cloudflare 账号...");
  try {
    const existingSecrets = await listSecrets(apiToken);
    console.log(`  ✅  连接成功! 项目 "${CONFIG.projectName}" 已有 ${existingSecrets.length} 个 Secrets\n`);
  } catch (err) {
    console.log(`❌  连接失败: ${err.message}`);
    console.log("  💡  请检查 API Token 是否正确");
    process.exit(1);
  }

  // 配置 Secrets
  console.log("📦  正在配置 Secrets...\n");
  for (const [name, value] of Object.entries(CONFIG.secrets)) {
    try {
      await createOrUpdateSecret(apiToken, name, value);
    } catch (err) {
      console.log(`  ❌  ${name}: ${err.message}`);
    }
  }

  // 触发部署
  console.log("\n🚀  正在触发部署...");
  try {
    await triggerDeployment(apiToken);
  } catch (err) {
    console.log(`  ⚠️  ${err.message}`);
  }

  console.log("\n========================================");
  console.log("✅  配置完成！");
  console.log("\n🌐  访问您的博客测试:");
  console.log("    - https://www.bfbrion.top");
  console.log("    - https://my-blog-1vf.pages.dev");
}

main().catch((err) => {
  console.error("\n❌  执行出错:", err.message);
  process.exit(1);
});