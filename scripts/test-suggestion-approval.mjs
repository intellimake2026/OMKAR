import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createClient} from '@supabase/supabase-js';
import {createServerClient} from '@supabase/ssr';
const base=process.env.TEST_BASE_URL||'http://localhost:3002';
const url=process.env.NEXT_PUBLIC_OMKAR_SUPABASE_URL,key=process.env.NEXT_PUBLIC_OMKAR_SUPABASE_PUBLISHABLE_KEY;
const service=createClient(url,process.env.OMKAR_SUPABASE_SERVICE_ROLE_KEY,{auth:{persistSession:false}});
const users=[];let reportId;
async function account(admin=false){const email=`omkar-test-${randomUUID()}@example.com`,password=randomUUID()+randomUUID();const {data,error}=await service.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{is_admin:true}});assert.ifError(error);users.push(data.user.id);if(admin){const {error}=await service.from('omkar_admins').insert({user_id:data.user.id});assert.ifError(error);}let cookies=[];const auth=createServerClient(url,key,{cookies:{getAll:()=>cookies,setAll:items=>{for(const c of items){cookies=cookies.filter(x=>x.name!==c.name);cookies.push(c);}}}});const login=await auth.auth.signInWithPassword({email,password});assert.ifError(login.error);return {id:data.user.id,auth,cookie:()=>cookies.map(c=>`${c.name}=${c.value}`).join('; ')};}
async function request(path,user,method='GET',body,origin=base){return fetch(base+path,{method,redirect:'manual',headers:{...(user?{cookie:user.cookie()}:{}),...(method!=='GET'?{'Content-Type':'application/json',origin}:{})},...(body?{body:JSON.stringify(body)}:{})});}
try{
 const member=await account(),other=await account(),admin=await account(true);
 const submitted=await request('/api/reports',member,'POST',{page_path:'/processes/drilling',message:'Temporary integration test: verify the suggestion approval workflow.'});assert.equal(submitted.status,201);reportId=(await submitted.json()).id;
 const decision={id:reportId,status:'approved',previous_status:'open',admin_note:'Accepted for a content update.'};
 assert.equal((await request('/api/reports',member,'PATCH',decision)).status,403);
 assert.equal((await request('/api/reports',admin,'PATCH',decision,'https://example.org')).status,403);
 assert.equal((await request('/api/reports',admin,'PATCH',decision)).status,200);
 assert.equal((await request('/api/reports',admin,'PATCH',decision)).status,409);
 const mine=await request('/api/reports',member).then(r=>r.json());assert.equal(mine.find(r=>r.id===reportId).status,'approved');assert.equal(mine.find(r=>r.id===reportId).admin_note,decision.admin_note);
 assert.ok(!(await request('/api/reports',other).then(r=>r.json())).some(r=>r.id===reportId));
 for(const [previous_status,status] of [['approved','resolved'],['resolved','open'],['open','dismissed']])assert.equal((await request('/api/reports',admin,'PATCH',{...decision,previous_status,status})).status,200);
 assert.equal((await request('/api/reports',admin,'PATCH',{...decision,id:randomUUID()})).status,409);
 console.log('PASS approval, member-visible response, resolution, reopening, rejection, member isolation, admin-only authorization, CSRF, stale decisions and missing requests.');
}finally{
 if(reportId)await service.from('omkar_reports').delete().eq('id',reportId);
 for(const id of users){await service.from('omkar_admins').delete().eq('user_id',id);await service.auth.admin.deleteUser(id);}
 console.log('Temporary accounts and suggestion removed. No emails sent.');
}
