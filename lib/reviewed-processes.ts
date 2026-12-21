import type { Process } from './processes';
import { processFamilies } from './review-changes';

function recognizedFamily(value:unknown): value is typeof processFamilies[number] {
 return processFamilies.some(f=>f===value);
}
export function asReviewedProcess(slug:string,data:Record<string,unknown>):Process|undefined{
 if(!/^[a-z0-9][a-z0-9-]{0,149}$/.test(slug) || data.createdFromProposal!==true ||
   typeof data.name!=='string'||!recognizedFamily(data.family)||
   typeof data.summary!=='string'||typeof data.description!=='string'||typeof data.markdown!=='string')return;
 return { slug, name:data.name, family:data.family, group:data.family, summary:data.summary, description:data.description,
  characteristics:[], features:[], materials:[], applications:[], accent:'#24a8f2', icon:data.name.at(0)?.toUpperCase()??'P',
  status:'Reviewed', sourceKey:'managed',sourceFile:'Reviewed contributor submission' };
}
