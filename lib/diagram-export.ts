import type {DiagramDocument,DiagramItem} from './diagram-document';
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
// All text is retained, escaped, and wrapped; no summarizing, Markdown parsing, or ellipses.
export function diagramSvg(d:DiagramDocument){
 const pieces:string[]=[];
 function text(s:string,x:number,y:number,width:number,size=17){const max=Math.max(1,Math.floor(width/(size*.62)));const rows=s.split('\n').flatMap(line=>{const chars=Array.from(line);return chars.length?Array.from({length:Math.ceil(chars.length/max)},(_,i)=>chars.slice(i*max,(i+1)*max).join('')):[''];});pieces.push(`<text xml:space="preserve" x="${x}" y="${y+size}" font-size="${size}">${rows.map((r,i)=>`<tspan x="${x}" dy="${i?size*1.5:0}">${esc(r)}</tspan>`).join('')}</text>`);return y+rows.length*size*1.5;}
 function box(label:string,body:string,x:number,y:number,w:number){const start=pieces.length;let bottom=text(label,x+16,y+16,w-32,19);bottom=text(body,x+16,bottom+10,w-32)+18;pieces.splice(start,0,`<rect x="${x}" y="${y}" width="${w}" height="${bottom-y}" rx="10" fill="white" stroke="#bacbd8"/>`);return bottom+14;}
 function list(label:string,items:DiagramItem[],x:number,y:number,w:number){let bottom=text(label,x,y,w,22)+16;for(const i of items)bottom=box(i.label,i.body,x,bottom,w);if(!items.length)bottom=text('Not documented.',x,bottom,w)+16;return bottom;}
 let y=text(d.title,30,24,1340,30)+24;
 y=list('Parameters',d.parameters,350,y,700)+20;
 const left=list('Inputs',d.inputs,30,y,290),right=list('Outputs',d.outputs,1080,y,290);
 let middle=box(d.title,d.description,350,y,700);
 if(d.imageUrl){pieces.push(`<image x="350" y="${middle}" width="700" height="340" preserveAspectRatio="xMidYMid meet" href="${esc(d.imageUrl)}"><title>${esc(d.imageAlt)}</title></image>`);middle+=355;}
 middle=text(d.caption,350,middle,700)+20;y=Math.max(left,right,middle)+30;
 y=list('Process steps',d.steps,350,y,700)+20;y=list('Required capabilities',d.capabilities,350,y,700)+20;y=text(d.notes,30,y,1340)+30;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="${y}" viewBox="0 0 1400 ${y}" role="img"><title>${esc(d.title)}</title><rect width="1400" height="${y}" fill="#f0f6fb"/><g fill="#17354a" font-family="Arial,sans-serif">${pieces.join('')}</g></svg>`;
}
