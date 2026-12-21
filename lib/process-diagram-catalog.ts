import originalRepairs from './generated/original-diagram-repairs.json';
import verifiedLegacy from './generated/verified-legacy-diagrams.json';
import type { Process, ProcessImage } from './processes';

type Detail = NonNullable<ProcessImage['details']>;
type Repair = { title:string; alt:string; labels:string[]; steps:string[]; notes:string; reference?:string };
type LegacyEntry = { visible?:number[]; figures?:Record<string,Detail & {alt?:string}> };
const originals: Partial<Record<string, Repair>>=originalRepairs;
const imported: Partial<Record<string, LegacyEntry>>=verifiedLegacy;

function draftMarkdown(process: Process, repair: Repair) {
 return [
  '# '+process.name, '### 1. Process Overview & Definition', process.description,
  '### 2. Process Steps', repair.steps.map((item,index)=>`${index+1}. ${item}`).join('\n'),
  '### 3. Diagram Callouts', repair.labels.map(label=>`* ${label}`).join('\n'),
  '### 4. Evidence', repair.notes + (repair.reference ? `\n\n[Diagram reference](${repair.reference})` : ''),
 ].join('\n\n');
}

/** View metadata changes only. Original Drive manifests and R2 object keys stay intact. */
export function applyProcessDiagramCatalog(process:Process):Process{
 const repair=originals[process.slug];
 if(repair){
  const image:ProcessImage={
   key:`${process.slug}-original-repair`,title:repair.title,source:'Original OMKAR educational illustration',
   localSrc:`/process-diagrams/${process.slug}.jpeg`,alt:repair.alt,
   details:{labels:repair.labels,steps:repair.steps,notes:repair.notes,reference:repair.reference},
  };
  return {...process,images:[image],...(!process.sourceKey&&!process.bundledMarkdown ? {
   bundledMarkdown:draftMarkdown(process,repair),sourceFile:'OMKAR original educational profile',
  }:{})};
 }
 const meta=imported[process.slug];
 if(!process.images?.length)return process;
 return {...process,images:process.images.flatMap((image,index)=>{
  if(meta?.visible&&!meta.visible.includes(index))return [];
  const supplement=meta?.figures?.[index.toString()];
  const {alt,...details}=supplement??{};
  return [{...image,mediaIndex:image.mediaIndex??index,...(alt?{alt}:{}),
   ...(supplement?{details:{...image.details,...details}}:{})}];
 })};
}

/** Keep old URLs functional but do not serve a hidden misleading figure by its index. */
export function publishedProcessImage(process:Process|undefined, index:number) {
 const images=process?.images;
 if(!images?.length)return undefined;
 const selected=images.find((image,i)=>(image.mediaIndex??i)===index);
 return selected??(index===0&&images.length===1&&images[0].mediaIndex!==undefined?images[0]:undefined);
}
