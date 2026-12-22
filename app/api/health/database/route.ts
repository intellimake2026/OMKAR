import {serviceClient} from '@/lib/supabase/server';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=15;
const headers={'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'};
/** Public, read-only liveness probe. Never returns rows, credentials or error details. */
export async function GET(){
 try{
  const {error}=await serviceClient().from('omkar_content').select('key').limit(1).abortSignal(AbortSignal.timeout(10000));
  return Response.json({ok:!error,database:error?'unavailable':'reachable'},{status:error?503:200,headers});
 }catch{return Response.json({ok:false,database:'unavailable'},{status:503,headers});}
}
