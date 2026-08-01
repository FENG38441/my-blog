const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const https = require('https');

const ACCOUNT_ID = '0834dabf446ab616b8b98fe9368515db';
const PROJECT_NAME = 'my-blog';
const UPLOAD_TOKEN = process.argv[2];

if (!UPLOAD_TOKEN) {
  console.error('Usage: node deploy-pages.js <upload-token>');
  process.exit(1);
}

const BASE_DIR = path.join(__dirname, '.vercel', 'output', 'static');

function getFiles(dir, baseDir = dir) {
  const files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getFiles(fullPath, baseDir));
    } else {
      const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      files.push({ fullPath, relPath });
    }
  }
  return files;
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const types = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.css': 'text/css',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.ico': 'image/x-icon',
    '.txt': 'text/plain',
    '.xml': 'application/xml',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
    '.webp': 'image/webp',
    '.map': 'application/json',
    '': 'application/octet-stream',
  };
  return types[ext] || 'application/octet-stream';
}

function apiRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    
    const options = {
      hostname: 'api.cloudflare.com',
      path: path,
      method: method,
      headers: {
        'Authorization': `Bearer ${UPLOAD_TOKEN}`,
        'Content-Type': 'application/json',
      },
    };

    if (postData) {
      options.headers['Content-Length'] = Buffer.byteLength(postData);
    }

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve(data);
          }
        } else {
          reject(new Error(`Request failed (${method} ${path}): ${res.statusCode} - ${data}`));
        }
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function uploadAssets(assets) {
  const result = await apiRequest('POST', '/client/v4/pages/assets/upload', assets);
  return result;
}

async function createDeployment(workerJs, manifest, redirects, headers) {
  const form = new FormData();
  
  if (workerJs) {
    form.append('_worker.js', workerJs, { filename: '_worker.js', contentType: 'application/javascript' });
  }
  
  if (redirects) {
    form.append('_redirects', redirects, { filename: '_redirects', contentType: 'text/plain' });
  }
  
  if (headers) {
    form.append('_headers', headers, { filename: '_headers', contentType: 'text/plain' });
  }
  
  form.append('manifest', JSON.stringify(manifest), { contentType: 'application/json' });

  const boundary = `----DeployBoundary${Date.now()}`;
  const parts = [];

  for (const [key, value] of form.entries()) {
    const { data, filename, contentType } = value;
    parts.push(Buffer.from(`--${boundary}\r\n`));
    if (filename) {
      parts.push(Buffer.from(`Content-Disposition: form-data; name="${key}"; filename="${filename}"\r\n`));
    } else {
      parts.push(Buffer.from(`Content-Disposition: form-data; name="${key}"\r\n`));
    }
    parts.push(Buffer.from(`Content-Type: ${contentType}\r\n\r\n`));
    if (Buffer.isBuffer(data)) {
      parts.push(data);
    } else {
      parts.push(Buffer.from(data));
    }
    parts.push(Buffer.from(`\r\n`));
  }
  parts.push(Buffer.from(`--${boundary}--\r\n`));

  const body = Buffer.concat(parts);

  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.cloudflare.com',
      path: `/client/v4/accounts/${ACCOUNT_ID}/pages/projects/${PROJECT_NAME}/deployments`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${UPLOAD_TOKEN}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': body.length,
      },
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          try {
            resolve(JSON.parse(data));
          } catch {
            resolve(data);
          }
        } else {
          reject(new Error(`Deployment failed: ${res.statusCode} - ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

class FormData {
  constructor() {
    this._entries = [];
  }
  append(key, data, meta) {
    this._entries.push([key, { data: Buffer.isBuffer(data) ? data : Buffer.from(data), ...meta }]);
  }
  entries() {
    return this._entries;
  }
}

async function main() {
  console.log('📦 Reading build output...');
  const files = getFiles(BASE_DIR);
  console.log(`📁 Found ${files.length} files`);

  const assets = [];
  const manifest = {};

  for (const { fullPath, relPath } of files) {
    if (relPath === '_worker.js') continue;
    
    const content = fs.readFileSync(fullPath);
    const hash = crypto.createHash('sha256').update(content).digest('hex');
    const b64 = content.toString('base64');
    const contentType = getContentType(fullPath);
    
    assets.push({
      key: hash,
      value: b64,
      base64: true,
      metadata: { contentType },
    });
    
    manifest[relPath] = hash;
  }

  console.log('⬆️ Uploading assets...');
  try {
    // Upload in batches of 50
    const BATCH_SIZE = 50;
    for (let i = 0; i < assets.length; i += BATCH_SIZE) {
      const batch = assets.slice(i, i + BATCH_SIZE);
      console.log(`   Uploading batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(assets.length / BATCH_SIZE)}...`);
      await uploadAssets(batch);
    }
    console.log('✅ All assets uploaded');
  } catch (e) {
    console.error('❌ Asset upload failed:', e.message);
    process.exit(1);
  }

  let workerJs = null;
  const workerPath = path.join(BASE_DIR, '_worker.js');
  if (fs.existsSync(workerPath)) {
    workerJs = fs.readFileSync(workerPath);
    console.log('👷 Found _worker.js');
  }

  let redirects = null;
  const redirectsPath = path.join(BASE_DIR, '_redirects');
  if (fs.existsSync(redirectsPath)) {
    redirects = fs.readFileSync(redirectsPath);
    console.log('📄 Found _redirects');
  }

  let headers = null;
  const headersPath = path.join(BASE_DIR, '_headers');
  if (fs.existsSync(headersPath)) {
    headers = fs.readFileSync(headersPath);
    console.log('📄 Found _headers');
  }

  console.log('🚀 Creating deployment...');
  try {
    const result = await createDeployment(workerJs, manifest, redirects, headers);
    console.log('✅ Deployment created!');
    if (result.result && result.result.url) {
      console.log(`🌐 URL: ${result.result.url}`);
    }
    if (result.result && result.result.id) {
      console.log(`📋 Deployment ID: ${result.result.id}`);
    }
  } catch (e) {
    console.error('❌ Deployment failed:', e.message);
    process.exit(1);
  }
}

main().catch(console.error);
