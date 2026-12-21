import { parseReviewChange, reportStatuses } from '@/lib/review-changes';
import { identity, serviceClient, sameOrigin } from '@/lib/supabase/server';

export async function GET(){
 const user=await identity();
 if(!user)return new Response('Unauthorized',{status:401});
 let query=serviceClient().from('omkar_reports').select('*').order('created_at',{ascending:false}).limit(100);
 if(!user.admin)query=query.eq('user_id',user.id);
 const {data,error}=await query;
 return Response.json(error?{error:'Requests unavailable'}:data,{status:error?503:200,headers:{'Cache-Control':'private, no-store'}});
}
export async function POST(request:Request){
 const user=await identity();
 if(!user)return new Response('Unauthorized',{status:401});
 if(!sameOrigin(request))return new Response('Forbidden',{status:403});
 try{
  const body=await request.json();
  const change=parseReviewChange(body.proposed_change);
  if(body.proposed_change!=null&&!change)return Response.json({error:'Supply the values required for the selected change type.'},{status:400});
  if(typeof body.message!=='string'||body.message.trim().length<10||body.message.length>5000||
   typeof body.page_path!=='string'||!/^\/[a-z0-9/_-]{0,500}$/i.test(body.page_path))
   return Response.json({error:'Include a page path and a suggestion of 10–5000 characters.'},{status:400});
  const db=serviceClient();
  const {count,error:countError}=await db.from('omkar_reports').select('id',{count:'exact',head:true})
   .eq('user_id',user.id).gte('created_at',new Date(Date.now()-3600000).toISOString());
  if(countError)throw countError;
  if((count??0)>=10)return Response.json({error:'You can submit up to 10 requests per hour.'},{status:429});
  const {data,error}=await db.from('omkar_reports').insert({
   user_id:user.id,page_path:body.page_path,message:body.message.trim(),...(change?{proposed_change:change}:{})
  }).select('id').single();
  if(error)throw error;
  return Response.json(data,{status:201});
 }catch{return Response.json({error:'Unable to submit request'},{status:400});}
}
export async function PATCH(request:Request){
 const user=await identity();
 if(!user?.admin)return new Response('Forbidden',{status:403});
 if(!sameOrigin(request))return new Response('Forbidden',{status:403});
 try{
  const body=await request.json();
  if(typeof body.id!=='string'||!/^[0-9a-f-]{36}$/i.test(body.id)||!reportStatuses.includes(body.status)
   ||!reportStatuses.includes(body.previous_status)||typeof body.admin_note!=='string'||body.admin_note.length>5000)
   return new Response('Invalid update',{status:400});
  const {data,error}=await serviceClient().from('omkar_reports')
   .update({status:body.status,admin_note:body.admin_note,updated_at:new Date().toISOString()})
   .eq('id',body.id).eq('status',body.previous_status).select('id').maybeSingle();
  if(error)throw error;
  if(!data)return new Response('This suggestion changed. Refresh the review queue before updating it.',{status:409});
  return Response.json({ok:true});
 }catch{return new Response('Unable to update request',{status:400});}
}
