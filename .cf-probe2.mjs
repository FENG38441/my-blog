import fs from 'node:fs';
import https from 'node:https';
const t = JSON.parse(fs.readFileSync('.cf-refresh-resp.json','utf8').replace(/^\uFEFF/,''));
const TOKEN = t.access_token;
function req(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const options = { hostname:'api.cloudflare.com', path, method,
      headers:{ 'Authorization':`Bearer ${TOKEN}`, 'Content-Type':'application/json' } };
    if (data) options.headers['Content-Length'] = Buffer.byteLength(data);
    const r = https.request(options,(res)=>{let s='';res.on('data',c=>s+=c);res.on('end',()=>resolve({status:res.statusCode,body:s}));});
    r.on('error',reject); if(data)r.write(data); r.end();
  });
}
const r = await req('GET','/client/v4/accounts?per_page=50');
console.log('accounts ->', r.status);
const j = JSON.parse(r.body);
console.log(JSON.stringify(j.result?.map(a=>({id:a.id,name:a.name})),null,1));
