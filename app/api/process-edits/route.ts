import {identity,serviceClient,sameOrigin} from '@/lib/supabase/server';
import {processEdit} from '@/lib/process-edit';
import {validDiagram} from '@/lib/diagram-document';
export async function GET(request:Request){
 const user=await identity();if(!user)return Response.json({error:'Sign in to suggest changes.'},{status:401});
 try{const entry=await processEdit(new URL(request.url).searchParams.get('slug')??'');if(!entry)return Response.json({error:'Unknown process.'},{status:404});return Response.json({key:entry.key,version:entry.version,diagram:entry.diagram},{headers:{'Cache-Control':'private, no-store'}});}catch{return Response.json({error:'The current process could not be loaded. Try again.'},{status:503});}
}
export async function POST(request:Request){
 const user=await identity();if(!user)return Response.json({error:'Sign in to suggest changes.'},{status:401});if(!sameOrigin(request))return Response.json({error:'Forbidden'},{status:403});
 try{
 const raw=await request.text();if(raw.length>180000)return Response.json({error:'Proposal is too large.'},{status:413});const body=JSON.parse(raw);
 if(typeof body.slug!=='string'||!Number.isInteger(body.version)||body.version<0||!validDiagram(body.diagram)||typeof body.reason!=='string'||body.reason.length>5000)return Response.json({error:'Check the diagram fields. Use a title and a valid HTTPS image URL, or leave the image URL empty.'},{status:400});
 const entry=await processEdit(body.slug);if(!entry)return Response.json({error:'Unknown process.'},{status:404});
 if(entry.version!==body.version)return Response.json({error:'This process changed while you were editing. Keep a copy of your draft, then reload and review the latest version.'},{status:409});
 if(JSON.stringify(entry.diagram)===JSON.stringify(body.diagram))return Response.json({error:'No changes to submit.'},{status:400});
 const db=serviceClient();
 if(user.admin){const {data,error}=await db.rpc('omkar_publish',{p_key:entry.key,p_data:{...entry.data,diagram:body.diagram,name:body.diagram.title,description:body.diagram.description},p_version:entry.version,p_editor:user.id});if(error)return Response.json({error:error.message.includes('Version conflict')?'The process changed. Reload before publishing.':'Unable to publish.'},{status:error.message.includes('Version conflict')?409:503});return Response.json({published:true,version:data,diagram:body.diagram});}
 if(body.reason.trim().length<10)return Response.json({error:'Explain your change in at least 10 characters.'},{status:400});
 const {count,error:countError}=await db.from('omkar_reports').select('id',{count:'exact',head:true}).eq('user_id',user.id).gte('created_at',new Date(Date.now()-3600000).toISOString());if(countError)throw countError;if((count??0)>=10)return Response.json({error:'You can submit up to 10 requests per hour.'},{status:429});
 const {data,error}=await db.from('omkar_reports').insert({user_id:user.id,page_path:`/processes/${body.slug}`,message:body.reason,proposal:{key:entry.key,version:entry.version,diagram:body.diagram,before:entry.diagram}}).select('id').single();if(error)throw error;
 return Response.json({published:false,id:data.id},{status:201});
 }catch{return Response.json({error:'Unable to save your changes. Your draft has been kept; please try again.'},{status:503});}
}
