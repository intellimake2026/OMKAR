/** Preserve every source character so editing one box does not rewrite other sections. */
export function editableSections(markdown:string){
 const starts=[...markdown.matchAll(/^#{1,3}[^\S\r\n]+[^\r\n]+(?:\r?\n|$)/gm)];
 const sections:{heading:string;prefix:string;body:string}[]=[];
 if(!starts.length)return [{heading:'Process information',prefix:'',body:markdown}];
 if(starts[0].index!>0)sections.push({heading:'Introduction',prefix:'',body:markdown.slice(0,starts[0].index)});
 starts.forEach((m,i)=>sections.push({heading:m[0].replace(/^#+\s*/,'').trim(),prefix:m[0],body:markdown.slice(m.index!+m[0].length,starts[i+1]?.index??markdown.length)}));
 return sections;
}
export function joinEditableSections(sections:ReturnType<typeof editableSections>){return sections.map((s,i)=>{const text=s.prefix+s.body;return i<sections.length-1&&text&&!text.endsWith('\n')?text+'\n':text;}).join('');}
