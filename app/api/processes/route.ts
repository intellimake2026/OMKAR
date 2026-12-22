import {identity,sameOrigin,serviceClient} from '@/lib/supabase/server';
import {processes} from '@/lib/processes';
import {customProcess,validProcessSlug} from '@/lib/custom-process';
import {managedEntry} from '@/lib/managed-content';
export async function POST(request:Request){
 const user=await identity();if(!user)return Response.json({error:'Sign in to add a process.'},{status:401});if(!sameOrigin(request))return Response.json({error:'Forbidden'},{status:403});
 try{const raw=await request.text();if(raw.length>20000)return Response.json({error:'Process is too large.'},{status:413});const body=JSON.parse(raw);
 if(typeof body.name!=='string'||typeof body.slug!=='string'||!validProcessSlug(body.slug)||typeof body.summary!=='string'||typeof body.description!=='string'||!body.description.trim()||body.description.length>10000||typeof body.sources!=='string'||body.sources.length>5000)return Response.json({error:'Enter a name, summary, description and valid page address.'},{status:400});
 const key=`process:${body.slug}`;const diagram={schemaVersion:1,catalog:{recordType:'custom-process',family:body.family,summary:body.summary},title:body.name,description:body.description,imageUrl:'',imageAlt:'',caption:'',notes:body.sources,inputs:[],outputs:[],parameters:[],steps:[],capabilities:[]};
 const data={recordType:'custom-process',name:body.name,summary:body.summary,description:body.description,family:body.family,diagram};
 if(!customProcess(key,data))return Response.json({error:'Check the process name, summary and family.'},{status:400});
 if(processes.some(p=>p.slug===body.slug)||await managedEntry(key))return Response.json({error:'That page address is already in use. Choose another, or edit the existing process.'},{status:409});
 const db=serviceClient();
 if(user.admin){const {data:version,error}=await db.rpc('omkar_publish',{p_key:key,p_data:data,p_version:0,p_editor:user.id});if(error)return Response.json({error:error.message.includes('Version conflict')?'That process was just created. Choose another address.':'Unable to create process.'},{status:error.message.includes('Version conflict')?409:503});return Response.json({published:true,version,url:`/processes/${body.slug}`},{status:201});}
 const {count,error:countError}=await db.from('omkar_reports').select('id',{count:'exact',head:true}).eq('user_id',user.id).gte('created_at',new Date(Date.now()-3600000).toISOString());if(countError)throw countError;if((count??0)>=10)return Response.json({error:'You can submit up to 10 requests per hour.'},{status:429});
 const {error}=await db.from('omkar_reports').insert({user_id:user.id,page_path:'/processes',message:`New process proposal: ${body.name}`,proposal:{key,version:0,diagram,before:diagram,newProcess:data}});if(error)throw error;return Response.json({published:false},{status:201});
 }catch{return Response.json({error:'Unable to save this process. Please try again.'},{status:503});}
}
