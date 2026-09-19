import fs from 'node:fs';
import https from 'node:https';

const t = JSON.parse(fs.readFileSync('.cf-refresh-resp.json','utf8').replace(/^\uFEFF/,''));
const TOKEN = t.access_token;
const ACCOUNT = '0834dabf446ab616b8b98fe9368515db';

function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = {
      hostname: 'api.cloudflare.com', path, method,
      headers: { 'Authorization': `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    };
    if (data) options.headers['Content-Length'] = Buffer.byteLength(data);
    const r = https.request(options, (res) => {
      let s=''; res.on('data',c=>s+=c);
      res.on('end',()=>resolve({status:res.statusCode, body:s}));
    });
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

const calls = [
  ['GET', '/client/v4/user/tokens/verify'],
  ['GET', `/client/v4/accounts/${ACCOUNT}/pages/projects`],
  ['GET', `/client/v4/accounts/${ACCOUNT}/builds`],
  ['GET', `/client/v4/accounts/${ACCOUNT}/workers/scripts`],
];
for (const [m,p] of calls) {
  const r = await req(m,p);
  console.log(`\n### ${m} ${p} -> ${r.status}`);
  try {
    const j = JSON.parse(r.body);
    console.log(JSON.stringify(j, null, 1).slice(0, 2500));
  } catch { console.log(r.body.slice(0,800)); }
}
