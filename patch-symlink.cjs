// Patch fs to handle Windows symlink issues by falling back to copy
const fs = require('fs');
const path = require('path');

const origSymlinkSync = fs.symlinkSync;
fs.symlinkSync = function(target, link, type) {
  try { return origSymlinkSync.call(this, target, link, type); } catch(e) {
    if (e.code === 'EPERM' || e.errno === -4058 || (e.message && e.message.includes('EPERM'))) {
      // Remove existing if any
      try { fs.rmSync(link, { recursive: true, force: true }); } catch(_) {}
      const stat = tryStat(target);
      if (stat && stat.isDirectory()) {
        fs.cpSync(target, link, { recursive: true, force: true });
      } else {
        fs.copyFileSync(target, link);
      }
      return;
    }
    throw e;
  }
};

function tryStat(p) {
  try { return fs.statSync(p); } catch(_) { return null; }
}

// Also patch fs.symlink (async version)
const origSymlink = fs.symlink;
fs.symlink = function(target, link, type, cb) {
  if (typeof type === 'function') { cb = type; type = undefined; }
  try { fs.symlinkSync(target, link, type); cb(null); } catch(e) { cb(e); }
};

// Also patch fs.linkSync (hard links)
if (fs.linkSync) {
  const origLinkSync = fs.linkSync;
  fs.linkSync = function(target, link) {
    try { return origLinkSync.call(this, target, link); } catch(e) {
      if (e.code === 'EPERM' || e.errno === -4058) {
        try { fs.rmSync(link, { recursive: true, force: true }); } catch(_) {}
        const stat = tryStat(target);
        if (stat && stat.isDirectory()) {
          fs.cpSync(target, link, { recursive: true, force: true });
        } else {
          fs.copyFileSync(target, link);
        }
        return;
      }
      throw e;
    }
  };
}

// Also patch fs.link (async)
if (fs.link) {
  const origLink = fs.link;
  fs.link = function(target, link, cb) {
    try { fs.linkSync(target, link); cb(null); } catch(e) { cb(e); }
  };
}

// Also patch fs.renameSync for cross-device issues
if (fs.renameSync) {
  const origRenameSync = fs.renameSync;
  fs.renameSync = function(oldPath, newPath) {
    try { return origRenameSync.call(this, oldPath, newPath); } catch(e) {
      if (e.code === 'EPERM' || e.errno === -4058 || e.code === 'EXDEV') {
        fs.cpSync(oldPath, newPath, { recursive: true, force: true });
        fs.rmSync(oldPath, { recursive: true, force: true });
        return;
      }
      throw e;
    }
  };
}

console.log('[patch-symlink] fs.symlinkSync patched for Windows compatibility');