import { coreProfile } from '@/lib/core-profile';
import { coreSchematic } from '@/lib/core-schematic';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import artworkManifest from '@/assets/process-illustrations/prompts.json';
export const runtime='nodejs';
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}) {
 
 const {slug}=await params;
 const asset=artworkManifest.illustrations.find(a=>a.file===`${slug}.png`);
 if(!asset){const profile=coreProfile(slug);if(!profile)return new Response('Not found',{status:404});return new Response(coreSchematic(profile),{headers:{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'public, max-age=3600','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});}
 try {
  const data=await readFile(path.join(process.cwd(),'assets/process-illustrations',asset.file));
  return new Response(new Uint8Array(data),{headers:{'Content-Type':'image/png','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...(new URL(request.url).searchParams.has('download')?{'Content-Disposition':`attachment; filename="${asset.file}"`}:{})}});
 }catch{return new Response('Illustration temporarily unavailable',{status:503});}
}
