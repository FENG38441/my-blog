const fs = require('fs');
const path = require('path');

// Patch fs.symlinkSync to fallback on recursive copy when symlink fails
const origSymlinkSync = fs.symlinkSync;
fs.symlinkSync = function(target, linkPath, type) {
  try {
    return origSymlinkSync.call(this, target, linkPath, type);
  } catch (err) {
    if (err.code === 'EPERM' || err.message.includes('symlink') || err.errno === -4058) {
      const resolvedTarget = path.resolve(path.dirname(linkPath), target);
      try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
      if (fs.existsSync(resolvedTarget)) {
        fs.cpSync(resolvedTarget, linkPath, { recursive: true, force: true });
        return undefined;
      }
    }
    throw err;
  }
};

// Also patch fs.symlink (async)
const origSymlink = fs.symlink;
fs.symlink = function(target, linkPath, typeOrCb, cb) {
  if (typeof typeOrCb === 'function') { cb = typeOrCb; typeOrCb = undefined; }
  try {
    return origSymlink.call(this, target, linkPath, typeOrCb, cb);
  } catch (err) {
    if (err.code === 'EPERM' || err.message.includes('symlink') || err.errno === -4058) {
      const resolvedTarget = path.resolve(path.dirname(linkPath), target);
      try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
      if (fs.existsSync(resolvedTarget)) {
        fs.cpSync(resolvedTarget, linkPath, { recursive: true, force: true });
        if (cb) setImmediate(() => cb(null));
        return;
      }
    }
    throw err;
  }
};

// Also patch fs.promises.symlink
const origPromisesSymlink = fs.promises.symlink;
fs.promises.symlink = async function(target, linkPath, type) {
  try {
    return await origPromisesSymlink.call(this, target, linkPath, type);
  } catch (err) {
    if (err.code === 'EPERM' || err.message.includes('symlink') || err.errno === -4058) {
      const resolvedTarget = path.resolve(path.dirname(linkPath), target);
      try { await fs.promises.rm(linkPath, { recursive: true, force: true }); } catch (e) {}
      if (fs.existsSync(resolvedTarget)) {
        await fs.promises.cp(resolvedTarget, linkPath, { recursive: true, force: true });
        return undefined;
      }
    }
    throw err;
  }
};

// Also patch fs.promises.symlinkSync if it exists
if (fs.promises.symlinkSync) {
  const origPromisesSymlinkSync = fs.promises.symlinkSync;
  fs.promises.symlinkSync = function(target, linkPath, type) {
    try {
      return origPromisesSymlinkSync.call(this, target, linkPath, type);
    } catch (err) {
      if (err.code === 'EPERM' || err.message.includes('symlink') || err.errno === -4058) {
        const resolvedTarget = path.resolve(path.dirname(linkPath), target);
        try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
        if (fs.existsSync(resolvedTarget)) {
          fs.cpSync(resolvedTarget, linkPath, { recursive: true, force: true });
          return undefined;
        }
      }
      throw err;
    }
  };
}

console.log('[patch] fs.symlinkSync patched with copy fallback');
