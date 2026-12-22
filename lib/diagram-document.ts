import {flowData} from './flow-data';
import type {Process} from './processes';
export const regions=['inputs','outputs','parameters','steps','capabilities'] as const;
export type Region=typeof regions[number];
export type DiagramItem={label:string;body:string};
export type DiagramDocument={schemaVersion:1;catalog?:{recordType:'custom-process';family:string;summary:string};title:string;description:string;imageUrl:string;imageAlt:string;caption:string;notes:string}&Record<Region,DiagramItem[]>;
export function safeImageUrl(value:string){if(!value)return true;if(/^\/api\/(?:illustration\/[a-z0-9-]+|media\/[a-z0-9-]+\/\d+)$/.test(value))return true;try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
export function validDiagram(value:unknown):value is DiagramDocument{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const d=value as Record<string,unknown>,fields=['schemaVersion','title','description','imageUrl','imageAlt','caption','notes',...regions];
 if(d.catalog!==undefined){const c=d.catalog as Record<string,unknown>;if(!c||typeof c!=='object'||Array.isArray(c)||Object.keys(c).length!==3||c.recordType!=='custom-process'||typeof c.family!=='string'||c.family.length>100||typeof c.summary!=='string'||!c.summary.trim()||c.summary.length>1000)return false;fields.push('catalog');}
 if(Object.keys(d).length!==fields.length||Object.keys(d).some(k=>!fields.includes(k))||d.schemaVersion!==1)return false;
 const limits={title:200,description:10000,imageUrl:2000,imageAlt:1000,caption:3000,notes:10000};
 if(!Object.entries(limits).every(([k,n])=>typeof d[k]==='string'&&(d[k] as string).length<=n&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(d[k] as string)))return false;
 if(!(d.title as string).trim()||!safeImageUrl(d.imageUrl as string))return false;
 return regions.every(k=>Array.isArray(d[k])&&d[k].length<=40&&d[k].every((item:unknown)=>{if(!item||typeof item!=='object')return false;const i=item as Record<string,unknown>;return Object.keys(i).length===2&&typeof i.label==='string'&&i.label.length<=500&&typeof i.body==='string'&&i.body.length<=5000;}))&&JSON.stringify(d).length<=150000;
}
// Only used once to seed imported records. Authored text never goes through this conversion.
function sourceText(text:string){return text.replace(/<br\s*\/?\s*>/gi,'\n').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1 ($2)').replace(/\*\*/g,'').replace(/^\s*[*-] /gm,'').replace(/<[^>]+>/g,'');}
export function initialDiagram(process:Process,markdown:string):DiagramDocument{
 const flow=flowData(markdown);
 return {schemaVersion:1,title:process.name,description:process.description,imageUrl:`/api/illustration/${process.slug}`,imageAlt:`${process.name} process mechanism`,caption:'Process illustration · Not independently verified',notes:'Engineering values and diagram labels have not been independently verified.',...Object.fromEntries(regions.map(k=>[k,flow[k].map(item=>({label:sourceText(item.label),body:sourceText(item.body)}))]))} as DiagramDocument;
}
export type DiagramProposal={key:string;version:number;diagram:DiagramDocument;before:DiagramDocument;newProcess?:Record<string,unknown>};
export function diagramMarkdown(d:DiagramDocument){
 // Indented blocks preserve literal punctuation rather than interpreting authored Markdown.
 const literal=(s:string)=>s.split('\n').map(line=>'    '+line).join('\n');
 return `# Current process diagram\n\n${literal(d.title)}\n\n${literal(d.description)}\n\n`+regions.map(k=>`## ${k}\n\n`+d[k].map(i=>literal(i.label)+'\n\n'+literal(i.body)).join('\n\n')).join('\n\n')+`\n\n## Illustration\n\n${literal(d.imageUrl)}\n\n${literal(d.imageAlt)}\n\n${literal(d.caption)}\n\n## Notes\n\n${literal(d.notes)}\n`;
}
