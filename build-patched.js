const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Patch fs.symlinkSync to fallback on copy when symlink fails
const originalSymlinkSync = fs.symlinkSync;
fs.symlinkSync = function(target, linkPath, type) {
  try {
    return originalSymlinkSync.call(this, target, linkPath, type);
  } catch (err) {
    if (err.code === 'EPERM' || err.message.includes('symlink')) {
      // Fallback: copy the target directory instead of symlinking
      const resolvedTarget = path.resolve(path.dirname(linkPath), target);
      if (fs.existsSync(resolvedTarget)) {
        // Remove existing link/dir if it exists
        try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
        fs.cpSync(resolvedTarget, linkPath, { recursive: true });
        return;
      }
    }
    throw err;
  }
};

// Also patch the async version
const originalSymlink = fs.symlink;
fs.symlink = function(target, linkPath, type, callback) {
  if (typeof type === 'function') {
    callback = type;
    type = undefined;
  }
  try {
    return originalSymlink.call(this, target, linkPath, type, callback);
  } catch (err) {
    if (err.code === 'EPERM' || err.message.includes('symlink')) {
      const resolvedTarget = path.resolve(path.dirname(linkPath), target);
      try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
      fs.cpSync(resolvedTarget, linkPath, { recursive: true });
      if (callback) callback(null);
      return;
    }
    throw err;
  }
};

console.log('Patched fs.symlinkSync to fallback on copy...');
console.log('Running Vercel build...');

try {
  execSync('npx vercel build', { 
    stdio: 'inherit',
    cwd: __dirname,
    env: { ...process.env, VERCEL_BUILDER_DEBUG: '1' }
  });
  console.log('Vercel build succeeded!');
} catch (err) {
  console.log('Vercel build failed (may be expected):', err.message);
}

console.log('\nNow running next-on-pages --skip-build...');
try {
  execSync('npx @cloudflare/next-on-pages --skip-build', { 
    stdio: 'inherit',
    cwd: __dirname 
  });
  console.log('next-on-pages conversion succeeded!');
} catch (err) {
  console.log('next-on-pages conversion failed:', err.message);
}
