import { applyReviewChange, parseReviewChange, reportStatuses, reviewField, slugifyProcessName } from '@/lib/review-changes';
import { identity, serviceClient, sameOrigin } from '@/lib/supabase/server';
import { processes } from '@/lib/processes';
import { managedEntry } from '@/lib/managed-content';
import { getR2Text } from '@/lib/r2';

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
  if(change?.scope==='new-process' && body.page_path!=='/processes')return new Response('Invalid proposal target',{status:400});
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
  const db=serviceClient();
  if(body.status==='approved'&&body.previous_status==='open'){
   const {data:report,error:reportError}=await db.from('omkar_reports').select('status,page_path,message,proposed_change').eq('id',body.id).maybeSingle();
   if(reportError)throw reportError;
   if(report?.status!=='open')return new Response('This suggestion changed. Refresh before reviewing.',{status:409});
   const change=parseReviewChange(report.proposed_change);
   const target=/^\/processes\/([a-z0-9][a-z0-9-]{0,149})$/.exec(report.page_path)?.[1];
   const isNew=change?.scope==='new-process';
   const field=change&&reviewField(change.field);
   if(change&&(isNew||target&&field)){
    const slug=isNew?slugifyProcessName(change.field):target!;
    const key=`process:${slug}`;
    const base=processes.find(p=>p.slug===slug);
    const managed=await managedEntry(key);
    let next:Record<string,unknown>;
    if(isNew){
     if(base||managed)return new Response('A process with this name already exists. Submit a correction instead.',{status:409});
     next={createdFromProposal:true,name:change.field,family:change.family,summary:change.after,description:change.after,
      markdown:`# ${change.field}\n\n### Full Overview\n${change.after}\n\n### Contributor references\n${report.message}`};
    }else{
     if(!base&&managed?.data.createdFromProposal!==true)return new Response('Process no longer exists.',{status:409});
     const current=managed?.data[field!]??(field==='markdown'?(base?.bundledMarkdown ?? (base?.sourceKey?await getR2Text(base.sourceKey):undefined)):base?.[field!]);
     if(typeof current!=='string')return new Response('This field is unavailable for automatic approval.',{status:409});
     const updated=applyReviewChange(current,change);
     if(updated===undefined)return new Response('The current text does not uniquely match this proposal. Compare the live page before resubmitting.',{status:409});
     if(updated.length>(field==='markdown'?200000:10000))return new Response('The approved field would exceed its size limit.',{status:409});
     next={...managed?.data,[field!]:updated};
     // For contributor-authored processes the generated document mirrors the Full Overview.
     if(managed?.data.createdFromProposal===true&&field==='summary'&&typeof managed.data.markdown==='string'){
      const marker='\n\n### Full Overview\n';
      const start=managed.data.markdown.indexOf(marker);
      const end=managed.data.markdown.indexOf('\n\n### Contributor references\n',start+marker.length);
      if(start>=0&&end>=0)next.markdown=managed.data.markdown.slice(0,start+marker.length)+updated+managed.data.markdown.slice(end);
     }
    }
    const {data:version,error}=await db.rpc('omkar_approve_process_suggestion',{
     p_report:body.id,p_editor:user.id,p_key:key,p_data:next,p_version:managed?.version??0,p_note:body.admin_note
    });
    if(error)return new Response(error.message.includes('Version conflict')?'This suggestion or process changed. Refresh before reviewing.':'Unable to publish approved change.',{status:error.message.includes('Version conflict')?409:503});
    return Response.json({ok:true,published:true,version});
   }
  }
  const {data,error}=await db.from('omkar_reports')
   .update({status:body.status,admin_note:body.admin_note,updated_at:new Date().toISOString()})
   .eq('id',body.id).eq('status',body.previous_status).select('id').maybeSingle();
  if(error)throw error;
  if(!data)return new Response('This suggestion changed. Refresh the review queue before updating it.',{status:409});
  return Response.json({ok:true});
 }catch{return new Response('Unable to update request',{status:400});}
}
