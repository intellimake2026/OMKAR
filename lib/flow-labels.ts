/** Split a source enumeration without breaking parenthetical qualifications. */
export function sourceItems(text:string){
 const parts:string[]=[];let start=0,depth=0;
 for(let i=0;i<text.length;i++){if(text[i]==='(')depth++;if(text[i]===')')depth=Math.max(0,depth-1);if(depth===0&&(text[i]===','||text[i]===';')){parts.push(text.slice(start,i).trim());start=i+1;}}
 parts.push(text.slice(start).trim());return parts.filter(Boolean);
}
export function sourceLabel(text:string){return text.replace(/\*\*/g,'').replace(/\([^)]*\)/g,'').replace(/\$[^$]*\$/g,'').replace(/:\s*$/,'').trim();}
