import {validDiagram} from '@/lib/diagram-document';
import {diagramSvg} from '@/lib/diagram-export';
import { catalogMarkdown } from '@/lib/catalog-markdown';
import { coreProfile } from '@/lib/core-profile';
import { coreSchematic } from '@/lib/core-schematic';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import artworkManifest from '@/assets/process-illustrations/prompts.json';
import { managedEntry } from '@/lib/managed-content';
import {findProcess} from '@/lib/find-process';
import { getR2Text } from '@/lib/r2';
import { processDiagram } from '@/lib/process-diagram';
export const runtime='nodejs';
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}) {
 
 const {slug}=await params;
 const process=await findProcess(slug);
 if(!process)return new Response('Not found',{status:404});
 try {
  const edited=await managedEntry(`process:${slug}`);
  if(validDiagram(edited?.data.diagram))return new Response(diagramSvg(edited.data.diagram),{headers:{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; img-src 'self' https:; sandbox",...(new URL(request.url).searchParams.has('download')?{'Content-Disposition':`attachment; filename="${slug}-knowledge.svg"`}:{})}});
  const markdown=edited?.data.markdown??(process.sourceKey?await getR2Text(process.sourceKey):catalogMarkdown(process));
  if(!markdown)return new Response('No source Markdown available',{status:404});
  const asset=artworkManifest.illustrations.find(a=>a.file===`${slug}.png`);
  const artwork=asset?'data:image/png;base64,'+(await readFile(path.join(globalThis.process.cwd(),'assets/process-illustrations',asset.file))).toString('base64'):coreProfile(slug)?'data:image/svg+xml;base64,'+Buffer.from(coreSchematic(coreProfile(slug)!)).toString('base64'):undefined;
  return new Response(processDiagram(markdown,edited?.data.name??process.name,artwork),{headers:{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox",...(new URL(request.url).searchParams.has('download')?{'Content-Disposition':`attachment; filename="${slug}-knowledge.svg"`}:{})}});
 }catch{return new Response('Diagram source temporarily unavailable',{status:503});}
}
