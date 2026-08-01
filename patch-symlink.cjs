const fs = require('fs');
const path = require('path');

const origSymlinkSync = fs.symlinkSync;
fs.symlinkSync = function(target, link, type) {
  try { return origSymlinkSync.call(this, target, link, type); } catch(e) {
    if (e.code === 'EPERM' || e.errno === -4058 || (e.message && e.message.includes('EPERM'))) {
      try { fs.rmSync(link, { recursive: true, force: true }); } catch(_) {}
      const resolvedTarget = path.resolve(path.dirname(link), target);
      const stat = tryStat(resolvedTarget);
      if (stat && stat.isDirectory()) {
        fs.cpSync(resolvedTarget, link, { recursive: true, force: true });
      } else if (stat && stat.isFile()) {
        fs.copyFileSync(resolvedTarget, link);
      } else {
        fs.mkdirSync(path.dirname(link), { recursive: true });
        fs.cpSync(resolvedTarget, link, { recursive: true, force: true });
      }
      return;
    }
    throw e;
  }
};

function tryStat(p) {
  try { return fs.statSync(p); } catch(_) { return null; }
}

const origSymlink = fs.symlink;
fs.symlink = function(target, link, type, cb) {
  if (typeof type === 'function') { cb = type; type = undefined; }
  try { fs.symlinkSync(target, link, type); cb(null); } catch(e) { cb(e); }
};

if (fs.linkSync) {
  const origLinkSync = fs.linkSync;
  fs.linkSync = function(target, link) {
    try { return origLinkSync.call(this, target, link); } catch(e) {
      if (e.code === 'EPERM' || e.errno === -4058) {
        try { fs.rmSync(link, { recursive: true, force: true }); } catch(_) {}
        const resolvedTarget = path.resolve(path.dirname(link), target);
        const stat = tryStat(resolvedTarget);
        if (stat && stat.isDirectory()) {
          fs.cpSync(resolvedTarget, link, { recursive: true, force: true });
        } else {
          fs.copyFileSync(resolvedTarget, link);
        }
        return;
      }
      throw e;
    }
  };
}

if (fs.link) {
  const origLink = fs.link;
  fs.link = function(target, link, cb) {
    try { fs.linkSync(target, link); cb(null); } catch(e) { cb(e); }
  };
}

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
