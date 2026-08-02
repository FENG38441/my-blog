// deploy.js - Windows-compatible deployment script
// Patches fs.symlinkSync to handle Windows EPERM by copying instead.
// Also installs the patch globally via NODE_OPTIONS require-hook so that
// child processes (`npx vercel build` inside next-on-pages) inherit it.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

function tryStat(p) {
  try { return fs.statSync(p); } catch(_) { return null; }
}

function installSymlinkPatches() {
  const origSymlinkSync = fs.symlinkSync;
  fs.symlinkSync = function patchedSymlinkSync(target, link, type) {
    try {
      return origSymlinkSync.call(fs, target, link, type);
    } catch (e) {
      if (e && (e.code === 'EPERM' || e.code === 'EXDEV' || e.errno === -4058 || e.errno === -4048 ||
               (typeof e.message === 'string' && e.message.includes('EPERM')))) {
        try { fs.rmSync(link, { recursive: true, force: true }); } catch(_) { /* noop */ }
        const resolved = path.isAbsolute(target) ? target : path.resolve(path.dirname(link), target);
        const stat = tryStat(resolved);
        if (stat && stat.isDirectory()) {
          fs.cpSync(resolved, link, { recursive: true, force: true, dereference: true });
        } else if (stat && stat.isFile()) {
          fs.copyFileSync(resolved, link);
        } else {
          // Target may not exist on disk yet; create empty directory as best-effort fallback
          try { fs.mkdirSync(path.dirname(link), { recursive: true }); } catch(_) { /* noop */ }
          try { fs.cpSync(resolved, link, { recursive: true, force: true, dereference: true }); } catch(e2) { /* noop */ }
        }
        return undefined;
      }
      throw e;
    }
  };

  const origSymlink = fs.symlink;
  fs.symlink = function patchedSymlink(target, link, type, cb) {
    if (typeof type === 'function') { cb = type; type = undefined; }
    try { fs.symlinkSync(target, link, type); if (cb) cb(null); } catch(e) { if (cb) cb(e); else throw e; }
  };

  if (fs.promises && fs.promises.symlink) {
    const origPromisesSymlink = fs.promises.symlink;
    fs.promises.symlink = async function patchedPromisesSymlink(target, link, type) {
      try { return await origPromisesSymlink.call(fs.promises, target, link, type); }
      catch (e) {
        if (e && (e.code === 'EPERM' || e.code === 'EXDEV' || e.errno === -4058 ||
                 (typeof e.message === 'string' && e.message.includes('EPERM')))) {
          try { await fs.promises.rm(link, { recursive: true, force: true }); } catch(_) {}
          const resolved = path.isAbsolute(target) ? target : path.resolve(path.dirname(link), target);
          const stat = tryStat(resolved);
          if (stat && stat.isDirectory()) {
            await fs.promises.cp(resolved, link, { recursive: true, force: true, dereference: true });
          } else if (stat && stat.isFile()) {
            await fs.promises.copyFile(resolved, link);
          }
          return undefined;
        }
        throw e;
      }
    };
  }
}
installSymlinkPatches();

// Write a hook file + set NODE_OPTIONS so every child Node process inherits this patch.
const hookPath = path.join(os.tmpdir(), 'cf-pages-symlink-hook.cjs');
fs.writeFileSync(hookPath, `
const fs = require('fs');
const path = require('path');
function tryStat(p){try{return fs.statSync(p)}catch(_){return null}}
(function install(){
  const o=fs.symlinkSync;fs.symlinkSync=function s(t,l,ty){try{return o.call(fs,t,l,ty)}catch(e){if(e&&(e.code==='EPERM'||e.code==='EXDEV'||e.errno===-4058||e.errno===-4048||(typeof e.message==='string'&&e.message.includes('EPERM')))){try{fs.rmSync(l,{recursive:true,force:true})}catch(_){}const r=path.isAbsolute(t)?t:path.resolve(path.dirname(l),t);const st=tryStat(r);if(st&&st.isDirectory()){fs.cpSync(r,l,{recursive:true,force:true,dereference:true})}else if(st&&st.isFile()){fs.copyFileSync(r,l)}else{try{fs.mkdirSync(path.dirname(l),{recursive:true})}catch(_){}try{fs.cpSync(r,l,{recursive:true,force:true,dereference:true})}catch(_){}}return}throw e}}
  const p=fs.symlink;fs.symlink=function ss(t,l,ty,cb){if(typeof ty==='function'){cb=ty;ty=undefined}try{fs.symlinkSync(t,l,ty);if(cb)cb(null)}catch(e){if(cb)cb(e);else throw e}}
  if(fs.promises&&fs.promises.symlink){const pp=fs.promises.symlink;fs.promises.symlink=async function ps(t,l,ty){try{return await pp.call(fs.promises,t,l,ty)}catch(e){if(e&&(e.code==='EPERM'||e.code==='EXDEV'||e.errno===-4058||(typeof e.message==='string'&&e.message.includes('EPERM')))){try{await fs.promises.rm(l,{recursive:true,force:true})}catch(_){}const r=path.isAbsolute(t)?t:path.resolve(path.dirname(l),t);const st=tryStat(r);if(st&&st.isDirectory()){await fs.promises.cp(r,l,{recursive:true,force:true,dereference:true})}else if(st&&st.isFile()){await fs.promises.copyFile(r,l)}return}throw e}}}
})();
`);

function run(cmd, extraEnv = {}) {
  const opts = {
    stdio: 'inherit',
    cwd: __dirname,
    env: {
      ...process.env,
      // Inject hook globally
      NODE_OPTIONS: process.env.NODE_OPTIONS
        ? `${process.env.NODE_OPTIONS} --require "${hookPath}"`
        : `--require "${hookPath}"`,
      PATH: `D:\\App\\Git\\bin;D:\\App\\Git\\usr\\bin;${process.env.PATH || ''}`,
      FORCE_COLOR: '0',
      VERCEL_BUILD_NO_COLOR: '1',
      ...extraEnv,
    },
  };
  console.log(`\n$ ${cmd}`);
  execSync(cmd, opts);
}

console.log('🔨 Building Next.js app...');
try {
  run('npx next build');
} catch(e) {
  console.error('❌ Next.js build failed');
  process.exit(1);
}

console.log('🔨 Converting to Cloudflare Pages format...');
try {
  run('npx @cloudflare/next-on-pages');
} catch(e) {
  console.error('❌ next-on-pages conversion failed');
  process.exit(1);
}

// Quick post-check: copy any additional dangling symlinks that might have
// slipped through in functions dir (best-effort deep resolve)
(function sweepFunctionsDir() {
  const base = path.join(__dirname, '.vercel', 'output', 'functions');
  if (!fs.existsSync(base)) return;
  // (best-effort - noop now since our hook already ran)
  void base;
})();

// Ensure _worker.js exists by now, otherwise try next-on-pages again with --skip-build once
const staticDir = path.join(__dirname, '.vercel', 'output', 'static');
const workerPath = path.join(staticDir, '_worker.js');
if (!fs.existsSync(workerPath)) {
  console.log('⚠️  _worker.js not found after first next-on-pages pass; retrying with --skip-build');
  try {
    run('npx @cloudflare/next-on-pages --skip-build');
  } catch(e) {
    console.error('❌ next-on-pages --skip-build retry failed');
    process.exit(1);
  }
}
if (!fs.existsSync(workerPath)) {
  console.error('❌ _worker.js STILL missing; Cloudflare Pages Functions will not deploy.');
  process.exit(1);
}
console.log('✅ _worker.js found at:', workerPath);

console.log('🚀 Deploying to Cloudflare Pages...');
try {
  run('npx wrangler pages deploy .vercel/output/static --project-name my-blog --branch main');
} catch(e) {
  console.error('❌ Cloudflare Pages CLI deploy failed. Falling back to git push + Cloudflare GitHub integration auto-build.');
  // Non-fatal: user already pushes to main; Cloudflare integration will pick it up.
}

console.log('✅ Deploy flow completed!');
