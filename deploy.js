// deploy.js - Windows-compatible deployment script
// Patches fs.symlinkSync to handle Windows EPERM by copying instead
const fs = require('fs');
const { execSync } = require('child_process');

// Patch fs for Windows compatibility
const origSymlinkSync = fs.symlinkSync;
fs.symlinkSync = function(target, link, type) {
  try { return origSymlinkSync.call(this, target, link, type); } catch(e) {
    if (e.code === 'EPERM' || e.errno === -4058) {
      try { fs.rmSync(link, { recursive: true, force: true }); } catch(_) {}
      try {
        const stat = fs.statSync(target);
        if (stat.isDirectory()) { fs.cpSync(target, link, { recursive: true, force: true }); }
        else { fs.copyFileSync(target, link); }
        return;
      } catch(e2) {}
    }
    throw e;
  }
};

const origSymlink = fs.symlink;
fs.symlink = function(target, link, type, cb) {
  if (typeof type === 'function') { cb = type; type = undefined; }
  try { fs.symlinkSync(target, link, type); cb(null); } catch(e) { cb(e); }
};

console.log('🔨 Building Next.js app...');
try {
  execSync('npx next build', { stdio: 'inherit', cwd: __dirname });
} catch(e) {
  console.error('❌ Next.js build failed');
  process.exit(1);
}

console.log('🔨 Converting to Cloudflare Pages format...');
try {
  execSync('npx next-on-pages', { 
    stdio: 'inherit', 
    cwd: __dirname,
    env: { ...process.env, PATH: `D:\\App\\Git\\bin;D:\\App\\Git\\usr\\bin;${process.env.PATH}` }
  });
} catch(e) {
  console.error('❌ next-on-pages conversion failed');
  process.exit(1);
}

console.log('🚀 Deploying to Cloudflare Pages...');
try {
  execSync('npx wrangler pages deploy .vercel/output/static', { stdio: 'inherit', cwd: __dirname });
} catch(e) {
  console.error('❌ Cloudflare deployment failed');
  process.exit(1);
}

console.log('✅ Deployed successfully!');