import assert from 'node:assert/strict';
const base=process.env.TEST_BASE_URL||'https://omkar-rust.vercel.app';
for(const path of ['/','/processes','/machines','/capabilities','/search','/processes/drilling','/learn','/api/catalog','/api/health/database','/api/content/drilling','/api/diagram/drilling','/api/illustration/milling']){
 const r=await fetch(base+path,{redirect:'manual'});assert.equal(r.status,200,path);console.log('Public',path,r.status);await r.arrayBuffer();
}
for(const path of ['/api/admin/content','/api/reports','/api/session']){const r=await fetch(base+path,{redirect:'manual'});assert.equal(r.status,401,path);}
for(const [path,method] of [['/api/admin/content','PUT'],['/api/reports','POST'],['/api/reports','PATCH']]){const r=await fetch(base+path,{method,redirect:'manual',headers:{'Content-Type':'application/json',origin:base},body:'{}'});assert.equal(r.status,401,path);}
const admin=await fetch(base+'/admin',{redirect:'manual'});assert.equal(admin.status,307);assert.ok(admin.headers.get('location').includes('/admin/login'));console.log('PASS: anonymous viewing; account, reports, and admin operations remain protected.');
