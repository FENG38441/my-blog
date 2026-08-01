const fs = require('fs');
const path = require('path');

const vercelOutput = path.join(__dirname, '.vercel', 'output');
const functionsDir = path.join(vercelOutput, 'functions');
const staticDir = path.join(vercelOutput, 'static');

// The function dirs that Vercel tried to create via symlinks
// We need to create them by copying instead
const sourceFunc = path.join(functionsDir, 'mgmt-7f3a-9b2c', 'works.func');

// Functions that should exist (based on Next.js routes)
const missingFunctions = [
  'about.func',
  'contact.func',
  'home.func',
  'login.func',
  'publish.func',
  'resources.func',
  'works.func',
  'works/articles.func',
  'works/videos.func',
  'videos/[slug].func',
  'works/articles/[slug].func',
  '_not-found.func',
  'r2/[key].func',
  'api/auth/github.func',
  'api/auth/github/callback.func',
  'api/auth/gitee.func',
  'api/auth/gitee/callback.func',
  'api/logout.func',
  'api/me.func',
  'api/upload.func',
  'api/contact.func',
  'api/contact/reply.func',
  'api/contact/[id].func',
  'api/works.func',
  'api/works/[id].func',
  'api/works/[id]/comments.func',
  'api/works/[id]/like.func',
  'api/admin/works.func',
  'api/admin/works/[id].func',
];

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.log(`Source not found: ${src}`);
    return;
  }
  if (fs.existsSync(dest)) {
    console.log(`Already exists: ${dest}`);
    return;
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  
  // For functions that share code (most pages), we just need the .vc-config.json and ___next_launcher.cjs
  // that point to the right route. Let's create proper function directories.
  
  // Copy the launcher and config as a base
  const vcConfig = {
    runtime: 'nodejs20.x',
    handler: '___next_launcher.cjs',
    launcherType: 'Nodejs'
  };
  
  // Get the relative route path
  const relativePath = path.relative(functionsDir, dest).replace(/\.func$/, '');
  
  // Write the config
  fs.writeFileSync(path.join(dest, '.vc-config.json'), JSON.stringify(vcConfig, null, 2));
  
  // Create .next/server with manifest files
  const nextServerDir = path.join(dest, '.next', 'server');
  fs.mkdirSync(nextServerDir, { recursive: true });
  
  // Create app-paths-manifest.json
  const appPathsManifest = {
    version: 1,
    pages: {}
  };
  fs.writeFileSync(
    path.join(nextServerDir, 'app-paths-manifest.json'),
    JSON.stringify(appPathsManifest, null, 2)
  );
  
  // Create pages-manifest.json
  const pagesManifest = {
    version: 1,
    pages: {}
  };
  fs.writeFileSync(
    path.join(nextServerDir, 'pages-manifest.json'),
    JSON.stringify(pagesManifest, null, 2)
  );
  
  // Create routes-manifest.json
  const routesManifest = {
    version: 3,
    pages: {
      dynamic: [],
      nonDynamic: [relativePath]
    },
    rewrites: [],
    redirects: [],
    headers: [],
    dataRoutes: []
  };
  fs.writeFileSync(
    path.join(dest, '.next', 'routes-manifest.json'),
    JSON.stringify(routesManifest, null, 2)
  );
  
  // Copy the launcher from an existing function
  const launcherSrc = path.join(sourceFunc, '___next_launcher.cjs');
  if (fs.existsSync(launcherSrc)) {
    fs.copyFileSync(launcherSrc, path.join(dest, '___next_launcher.cjs'));
  } else {
    // Create a minimal launcher
    const launcher = `
const { createServer } = require('http');
const { parse } = require('url');

module.exports = async function(request, context) {
  const { IncomingMessage, ServerResponse } = require('http');
  const http = require('http');
  
  const server = createServer(async (req, res) => {
    // This will be replaced by next-on-pages conversion
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
  });
  
  return new Promise((resolve) => {
    server.listen(0, () => {
      const port = server.address().port;
      resolve({ port });
    });
  });
};
`;
    fs.writeFileSync(path.join(dest, '___next_launcher.cjs'), launcher);
  }
  
  console.log(`Created: ${relativePath}.func`);
}

console.log('Fixing Vercel output...');
console.log(`Source function: ${sourceFunc}`);
console.log(`Functions directory: ${functionsDir}`);
console.log();

// Create missing function directories
for (const funcName of missingFunctions) {
  const destPath = path.join(functionsDir, `${funcName}.func`);
  copyDir(sourceFunc, destPath);
}

// Also ensure static files are copied
const publicDir = path.join(__dirname, 'public');
const nextStaticDir = path.join(__dirname, '.next', 'static');

if (!fs.existsSync(staticDir)) {
  fs.mkdirSync(staticDir, { recursive: true });
}

// Copy public files
if (fs.existsSync(publicDir)) {
  const copyRecursive = (src, dest) => {
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) {
        fs.mkdirSync(destPath, { recursive: true });
        copyRecursive(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  };
  copyRecursive(publicDir, staticDir);
  console.log('Copied public files to static directory');
}

// Copy .next/static files
if (fs.existsSync(nextStaticDir)) {
  const nextStaticDest = path.join(staticDir, '_next', 'static');
  fs.mkdirSync(nextStaticDest, { recursive: true });
  const copyRecursive = (src, dest) => {
    const entries = fs.readdirSync(src, { withFileTypes: true });
    for (const entry of entries) {
      const srcPath = path.join(src, entry.name);
      const destPath = path.join(dest, entry.name);
      if (entry.isDirectory()) {
        fs.mkdirSync(destPath, { recursive: true });
        copyRecursive(srcPath, destPath);
      } else {
        fs.copyFileSync(srcPath, destPath);
      }
    }
  };
  copyRecursive(nextStaticDir, nextStaticDest);
  console.log('Copied .next/static files');
}

// Create builds.json if missing
const buildsJson = path.join(vercelOutput, 'builds.json');
if (!fs.existsSync(buildsJson)) {
  fs.writeFileSync(buildsJson, JSON.stringify({}, null, 2));
  console.log('Created builds.json');
}

// Create config.json if missing
const configJson = path.join(vercelOutput, 'config.json');
if (!fs.existsSync(configJson)) {
  const config = {
    framework: 'nextjs',
    buildCommand: 'next build',
    devCommand: 'next dev',
    installCommand: 'npm install',
    outputDirectory: '.next',
    cleanUrls: true,
    trailingSlash: false
  };
  fs.writeFileSync(configJson, JSON.stringify(config, null, 2));
  console.log('Created config.json');
}

console.log('\nDone! Vercel output is ready for next-on-pages --skip-build');
console.log('Total function directories:');
const funcDirs = fs.readdirSync(functionsDir, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => d.name);
console.log(funcDirs.length + ' function directories');
