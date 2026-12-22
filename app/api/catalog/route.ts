import { validateContent } from '@/lib/content-validation';
import { serviceClient } from '@/lib/supabase/server';
export async function GET(){const {data,error}=await serviceClient().from('omkar_content').select('key,data,version');if(error)return new Response('Catalog unavailable',{status:503});return Response.json((data??[]).filter(row=>validateContent(row.key,row.data)),{headers:{'Cache-Control':'private, no-store'}});}
