import type {Process} from './processes';
import {validDiagram} from './diagram-document';
export const processFamilies=['Subtractive Manufacturing','Additive Manufacturing','Forming','Casting','Joining','Surface Engineering & Finishing','Heat Treatment','Hybrid Processes'];
export const validProcessSlug=(s:string)=>/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s)&&s.length<=100&&!['new','edit'].includes(s);
export function customProcess(key:string,data:Record<string,unknown>):Process|null{
 const stored=data.diagram as {catalog?:Record<string,unknown>}|undefined;
 data={...stored?.catalog,...data};
 const slug=key.startsWith('process:')?key.slice(8):'';
 if(!validProcessSlug(slug)||data.recordType!=='custom-process'||typeof data.name!=='string'||!data.name.trim()||data.name.length>200||typeof data.summary!=='string'||!data.summary.trim()||data.summary.length>1000||typeof data.description!=='string'||data.description.length>10000||typeof data.family!=='string'||!processFamilies.includes(data.family)||!validDiagram(data.diagram))return null;
 return {slug,id:key,name:data.name,summary:data.summary,description:data.description,family:data.family,group:data.family,characteristics:[],features:[],materials:[],applications:[],accent:'#b54a1c',icon:'P',status:'Proposed',sourceFile:'Contributor-authored process',related:[],managed:true};
}
