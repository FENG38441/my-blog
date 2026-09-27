/**
 * Preload patch for Windows: fall back fs.symlink* to 'junction' (no admin
 * required) when a normal symlink fails with EPERM; last resort is a copy.
 * Inject with: NODE_OPTIONS="--require <abs path to this file>"
 */
const fs = require('fs');
const path = require('path');

function resolveTarget(linkPath, target) {
  return path.isAbsolute(target) ? target : path.resolve(path.dirname(linkPath), target);
}

function junctionFallbackSync(linkPath, target) {
  try {
    return fs.__origSymlinkSync.call(fs, target, linkPath, 'junction');
  } catch (err) {
    const resolved = resolveTarget(linkPath, target);
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
      try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
      fs.cpSync(resolved, linkPath, { recursive: true });
      return;
    }
    throw err;
  }
}

fs.__origSymlinkSync = fs.symlinkSync;
fs.symlinkSync = function patchedSymlinkSync(target, linkPath, type) {
  try {
    return fs.__origSymlinkSync.call(fs, target, linkPath, type);
  } catch (err) {
    if (err && (err.code === 'EPERM' || err.code === 'EACCES')) {
      return junctionFallbackSync(linkPath, target);
    }
    throw err;
  }
};

fs.__origSymlinkPromises = fs.promises.symlink;
fs.promises.symlink = async function patchedSymlink(target, linkPath, type) {
  try {
    return await fs.__origSymlinkPromises.call(fs.promises, target, linkPath, type);
  } catch (err) {
    if (err && (err.code === 'EPERM' || err.code === 'EACCES')) {
      try {
        return await fs.__origSymlinkPromises.call(fs.promises, target, linkPath, 'junction');
      } catch (err2) {
        const resolved = resolveTarget(linkPath, target);
        if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
          try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
          fs.cpSync(resolved, linkPath, { recursive: true });
          return;
        }
        throw err2;
      }
    }
    throw err;
  }
};

fs.__origSymlink = fs.symlink;
fs.symlink = function patchedSymlinkCb(target, linkPath, type, callback) {
  if (typeof type === 'function') {
    callback = type;
    type = undefined;
  }
  const cb = (err) => {
    if (err && (err.code === 'EPERM' || err.code === 'EACCES')) {
      fs.__origSymlink.call(fs, target, linkPath, 'junction', (err2) => {
        if (err2) {
          try {
            const resolved = resolveTarget(linkPath, target);
            if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) {
              try { fs.rmSync(linkPath, { recursive: true, force: true }); } catch (e) {}
              fs.cpSync(resolved, linkPath, { recursive: true });
              return callback && callback(null);
            }
          } catch (e) {
            err2 = e;
          }
        }
        callback && callback(err2);
      });
      return;
    }
    callback && callback(err);
  };
  return fs.__origSymlink.call(fs, target, linkPath, type, cb);
};
