import type { Process, ProcessImage } from './processes';

function unique(values: string[]) {
 const seen=new Set<string>();
 return values.map(v=>v.trim()).filter(v=>{
  const key=v.toLowerCase();
  if(!key||seen.has(key))return false;
  seen.add(key);
  return true;
 });
}
function stripMarkup(value:string){
 return value.replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/(\*\*|__|`)/g,'').trim();
}

// Imported profiles use inconsistent numbering; stop at the next section and
// don't interpret paragraphs or parameter tables as an operation sequence.
export function diagramStepsFromProfile(markdown:string){
 const lines=markdown.split(/\r?\n/);
 const start=lines.findIndex(line=>/^#{2,4}\s+(?:\d+[.)]\s*)?(?:key\s+)?process steps\b/i.test(line));
 if(start<0)return [];
 const section:string[]=[];
 for(const line of lines.slice(start+1)){
  if(/^#{1,4}\s/.test(line))break;
  const step=line.match(/^\s{0,2}\d+[.)]\s+(.+)$/);
  if(step) section.push(stripMarkup(step[1]));
 }
 return unique(section).slice(0,8);
}
export function diagramInformation(process:Pick<Process,'name'|'description'|'materials'|'sourceFile'|'bundledMarkdown'>,image:ProcessImage,markdown:string){
 const original=/^\/process-diagrams\/[a-z0-9-]+\.jpe?g$/.test(image.localSrc??'');
 // Older local releases encoded the exact callouts in the generated alt text.
 // Never infer callouts from other imported file names, titles, or profile text.
 const legacyBookLabels=original ? image.alt?.match(/ schematic showing (.+)\.$/i)?.[1].split(/,\s+/) : undefined;
 const labels=unique(image.details?.labels??legacyBookLabels??[]);
 const steps=unique(image.details?.steps??diagramStepsFromProfile(markdown||process.bundledMarkdown||'')).slice(0,8);
 return {
  labels,
  steps,
  original,
  notes:image.details?.notes?.trim(),
  reference:image.details?.reference?.startsWith('https://') ? image.details.reference : undefined,
  source:image.source.trim()||process.sourceFile,
  description:process.description.trim(),
  materials:unique(process.materials),
  sourceNote:original
   ? 'Original OMKAR schematic based on the profile. It is not to scale or a machine setup guide.'
   : 'Imported illustration. This guide describes what is shown; the source image does not independently verify machine settings or engineering values.',
 };
}
