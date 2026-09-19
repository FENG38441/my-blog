import fs from 'node:fs';
import https from 'node:https';
const TOKEN = JSON.parse(fs.readFileSync('.cf-refresh-resp.json','utf8').replace(/^\uFEFF/,'')).access_token;
const A = '0834dabf446ab616b8b98fe9368515db';
function req(path){return new Promise((res,rej)=>{
  const r=https.request({hostname:'api.cloudflare.com',path,method:'GET',
    headers:{'Authorization':`Bearer ${TOKEN}`,'Content-Type':'application/json'}},(x)=>{
    let s='';x.on('data',c=>s+=c);x.on('end',()=>res({status:x.statusCode,body:s}));});
  r.on('error',rej);r.end();});}
const paths = [
 `/client/v4/accounts/${A}/workers/builds`,
 `/client/v4/accounts/${A}/workers/scripts/my-blog/builds`,
 `/client/v4/accounts/${A}/workers/scripts/my-blog`,
 `/client/v4/accounts/${A}/workers/services`,
 `/client/v4/accounts/${A}/pages/projects/my-blog`,
];
for(const p of paths){
  const r=await req(p);
  console.log(`\n### ${p} -> ${r.status}`);
  console.log(r.body.slice(0,700));
}
