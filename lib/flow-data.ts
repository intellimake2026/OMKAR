import {editableSections} from './editable-profile';
import {sourceItems,sourceLabel} from './flow-labels';
export type FlowItem={label:string;body:string};
const cells=(line:string)=>line.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(s=>s.trim());
export function flowData(markdown:string){
 const sections=editableSections(markdown);
 const inputs:string[]=[],outputs:string[]=[],parameters:FlowItem[]=[],steps:FlowItem[]=[],capabilities:FlowItem[]=[];
 for(const section of sections){
  const {heading,body}=section;
  if(/inputs?\s*(?:&|and|\/)\s*outputs?/i.test(heading)){
   for(const line of body.split('\n')){const row=cells(line);if(/^\*{0,2}inputs?\*{0,2}\s*$/i.test(row[0]))inputs.push(row.slice(1).join(' | '));if(/^\*{0,2}outputs?\*{0,2}\s*$/i.test(row[0]))outputs.push(row.slice(1).join(' | '));}
  }else if(/\binputs?\b/i.test(heading))inputs.push(body);
  else if(/\boutputs?\b/i.test(heading))outputs.push(body);
  else if(/parameter|control variables/i.test(heading)){
   for(const line of body.split('\n')){
    const m=line.match(/^[*-]\s+\*\*(.*?)\*\*/);
    if(m)parameters.push({label:sourceLabel(m[1]),body:line.replace(/^[*-]\s+/,'')});
    else if(/^\|\s*\*\*/.test(line)){const row=cells(line);parameters.push({label:sourceLabel(row[0]),body:row.join(' — ')});}
   }
  }else if(/steps|workflow/i.test(heading)){
   for(const line of body.split(/\n(?=\d+\. )/).filter(l=>/^\s*\d+\. /m.test(l)))steps.push({label:sourceLabel(line.match(/\*\*(.*?)\*\*/)?.[1]??line.split('\n')[0].replace(/^\d+\. /,'')),body:line.replace(/^\s*\d+\. /,'')});
  }else if(/capabilit|sub.system/i.test(heading)){
   for(const line of body.split('\n')){
    if(/^\|\s*(?:\*\*)?\d+\./.test(line)){const text=cells(line).slice(1).join(' | ');capabilities.push({label:sourceLabel(text.match(/\*\*(.*?)\*\*/)?.[1]??sourceItems(text)[0]),body:text});}
    else if(/^[*-]\s+\*\*/.test(line)){capabilities.push({label:sourceLabel(line.match(/\*\*(.*?)\*\*/)?.[1]??line),body:line.replace(/^[*-]\s+/,'')});}
   }
  }
 }
 const io=(bodies:string[])=>bodies.flatMap(body=>{const parts=body.split(/<br\s*\/?\s*>| · |\n(?=[*-] )/i).filter(x=>x.trim());return parts.length>1?parts:sourceItems(body);}).map(body=>({label:sourceLabel(body.match(/\*\*(.*?)\*\*/)?.[1]??body),body}));
 return {sections,inputs:io(inputs),outputs:io(outputs),parameters,steps,capabilities};
}
