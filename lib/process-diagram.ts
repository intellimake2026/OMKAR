/** Symbolic tooling sketches, deliberately not dimensioned engineering drawings. */
export function processSchematic(name:string,x:number,y:number):string {
 const n=name.toLowerCase();
 const work='<path d="M190 150h260v65H190z" fill="#b9cbd1"/><path d="M190 150l35 -22h260l-35 22m35 -22v65l-35 22" fill="#dce7eb"/>';
 let tool='';
 if(/drill/.test(n))tool='<path d="M300 5h40v130l-20 27 -20 -27z" fill="#709da8"/><path d="M300 40l40 25 -40 25 40 25 -40 20" fill="none"/><path d="M370 60v65m-8 -12 8 12 8 -12" fill="none"/>';
 else if(/honing/.test(n))tool='<path d="M270 65h100v120H270z" fill="#dce7eb"/><path d="M300 20h40v165h-40z" fill="#709da8"/><path d="M287 80h13v80h-13zm53 0h13v80h-13z" fill="#e3ae87"/>';
 else if(/blanking/.test(n))tool='<path d="M250 15h140v35H250zm45 35h50v70h-50z" fill="#709da8"/><path d="M185 140h270v10H185z" fill="#e3ae87"/><path d="M240 170h55v55h-55zm105 0h55v55h-55z" fill="#709da8"/><path d="M410 55v65m-8 -12 8 12 8 -12" fill="none"/>';
 else if(/circular|arbor|grinding/.test(n))tool='<circle cx="320" cy="90" r="78" fill="#709da8"/><circle cx="320" cy="90" r="18" fill="#dce7eb"/><path d="M260 90a60 60 0 0 1 105 -40m-15 -1 15 1 -1 -15" fill="none"/>';
 else if(/band/.test(n))tool='<path d="M300 5h35v205h-35z" fill="#709da8"/><path d="M335 10l12 8 -12 8 12 8 -12 8 12 8 -12 8 12 8 -12 8 12 8 -12 8 12 8 -12 8 12 8 -12 8 12 8 -12 8" fill="#e3ae87"/>';
 else if(/broaching/.test(n))tool='<path d="M170 90h300v32H170z" fill="#709da8"/><path d="M190 90l12 -12 12 12 12 -16 12 16 12 -20 12 20 12 -24 12 24 12 -28 12 28 12 -32 12 32" fill="#e3ae87"/>';
 else if(/threading/.test(n))tool='<circle cx="320" cy="100" r="65" fill="#709da8"/><circle cx="320" cy="100" r="34" fill="#dce7eb"/><path d="M290 100h60v100h-60z" fill="#b9cbd1"/><path d="M290 120l60 15 -60 15 60 15 -60 15" fill="none"/>';
 else if(/gear/.test(n))tool='<circle cx="320" cy="150" r="65" fill="#b9cbd1" stroke-dasharray="12 7" stroke-width="12"/><circle cx="320" cy="150" r="20" fill="#fff"/><path d="M265 25h110v45H265z" fill="#709da8"/><path d="M275 25l15 45m5 -45 15 45m5 -45 15 45m5 -45 15 45" fill="none"/>';
 else tool='<path d="M295 10h50v135h-50z" fill="#709da8"/><path d="M295 75l50 20 -50 20 50 20" fill="none"/>';
 return `<g transform="translate(${x} ${y})" stroke="#35515e" stroke-width="3" stroke-linejoin="round">${/gear|threading/.test(n)?'':work}${tool}</g>`;
}

/** Deterministic, self-contained SVG: source text is escaped, never interpreted as markup. */
export function plain(value: string) {
 return value.replace(/<br\s*\/?\s*>/gi,' · ').replace(/\$([^$]+)\$/g,(_,s:string)=>s.replace(/\\(?:text|mathrm)\{([^}]+)\}/g,'$1').replace(/\\/g,'').replace(/[{}]/g,'')).replace(/[*_`]/g,'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
}
function splitItems(value:string) {
 if(/<br| · |•/i.test(value))return value.split(/<br\s*\/?\s*>| · |•/gi).map(plain).filter(Boolean);
 let depth=0, start=0;const items:string[]=[];
 for(let i=0;i<value.length;i++){if('([{'.includes(value[i]))depth++;if(')]}'.includes(value[i]))depth--;if(value[i]===','&&depth===0){items.push(plain(value.slice(start,i)));start=i+1;}}
 items.push(plain(value.slice(start)));return items.filter(Boolean);
}
export function diagramData(raw:string,name:string) {
 const md=raw.replace(/^```(?:markdown|md)?\s*\n/i,'').replace(/\n```\s*$/,'');
 const sections=Array.from(md.matchAll(/^###\s+(.*?)\r?\n([\s\S]*?)(?=^###\s|(?![\s\S]))/gm));
 const section=(re:RegExp)=>sections.find(m=>re.test(m[1]))?.[2]??'';
 const io=section(/inputs.*outputs/i);
 const row=(label:string)=>io.split('\n').find(l=>new RegExp(`^\\|\\s*\\*?\\*?${label}\\b`,'i').test(l))?.split('|').slice(2,-1).join('|')??'';
 const overview=section(/overview|definition/i).split(/\*\s+\*\*Process Classification:/i)[0];
 const parameters=Array.from(section(/parameters/i).matchAll(/^[*-]\s+\*\*(.+?)\*\*([^\n]*)/gm)).map(m=>({label:plain(m[1]).replace(/:$/,''),detail:plain(m[2])}));
 if(!parameters.length)for(const line of section(/parameters/i).split('\n')){if(/^\|\s*\*\*/.test(line)){const cells=line.split('|');parameters.push({label:plain(cells[1]),detail:plain(cells.slice(2,-1).join(' · '))});}}
 const steps=Array.from(section(/process steps/i).matchAll(/^\d+\.\s+(.+)(?:\r?\n)([\s\S]*?)(?=^\d+\.\s|(?![\s\S]))/gm)).map(m=>({label:plain(m[1]),detail:plain(m[2].replace(/---\s*$/,''))}));
 const capabilities=section(/required capabilities/i).split('\n').filter(l=>/^\|\s*(?:\*\*)?\d+\./.test(l)).map(l=>plain(l.split('|').slice(2,-1).join('|')));
 return {name,description:plain(overview).replace(/^Definition:\s*/i,'').replace(/\s*---$/,''),inputs:splitItems(row('Inputs')),outputs:splitItems(row('Outputs')),parameters,steps,capabilities};
}
const esc=(s:string)=>s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
function lines(text:string,max:number){const result:string[]=[];let line='';for(const word of text.split(/\s+/)){if(line.length+word.length+1>max&&line){result.push(line);line='';}line+=(line?' ':'')+word;}if(line)result.push(line);return result;}
function textBlock(text:string,x:number,y:number,width:number,size=18,max=99,full=text){const wrapped=lines(text,Math.max(8,Math.floor(width/(size*.55))));const visible=wrapped.slice(0,max);if(wrapped.length>max)visible[max-1]=visible[max-1].replace(/\s+\S*$/,'')+'…';return `<text x="${x}" y="${y}" font-size="${size}"><title>${esc(full)}</title>${visible.map((l,i)=>`<tspan x="${x}" dy="${i?size*1.35:0}">${esc(l)}</tspan>`).join('')}</text>`;}
function pictogram(label:string,x:number,y:number,scale=1){
 const n=label.split(':')[0].toLowerCase();let art='';
 if(/fluid|coolant|gas|air|conditioning|pressure/.test(n))art='<rect x="19" y="20" width="28" height="44" rx="10" fill="url(#teal)"/><path d="M27 20V10h12v10m-6 -10h18v13"/><path d="M59 35q-12 15 0 17q12 -2 0 -17" fill="#9fc4ca"/>';
 else if(/inspect|quality|metrology|measure/.test(n))art='<path d="M20 15h28v15q0 20 -14 20T20 30zm14 35v12m-13 0h26M20 21H10q0 20 15 19m23 -19h10q0 20 -15 19" fill="url(#metal)"/><circle cx="55" cy="54" r="15" fill="#edc0a5"/><path d="m48 54 5 5 9 -11" fill="none"/>';
 else if(/control|data|recipe|log|execution|program/.test(n))art='<rect x="15" y="12" width="43" height="53" rx="4" fill="#f7f7ef"/><path d="M27 8h18v12H27zm-3 24h25m-25 9h18m-18 9h22" fill="none"/><circle cx="56" cy="57" r="13" fill="#edc0a5"/><path d="m49 57 5 5 9 -10" fill="none"/>';
 else if(/fixtur|clamp|holding/.test(n))art='<path d="M12 62h50v6H12zm8 0V14h8v48m24 0V14h8v48M28 25h24v8H28" fill="url(#metal)"/><path d="M33 40h15v18H33z" fill="#9db6bf"/>';
 else if(/waste|chip|dust|emission|byproduct|auxiliary/.test(n))art='<path d="M12 57h52v10H12zm6 -8 8 -12 12 6 10 -15 12 22z" fill="#c1b1b5"/><path d="m20 18 6 5 -5 7 -7 -4zm26 -8 9 6 -6 9 -9 -6z" fill="url(#metal)"/>';
 else if(/motion|position|axis|feed/.test(n))art='<path d="M36 10v50m-25 -25h50M36 10l-7 9m7 -9 7 9M11 35l9 -7m-9 7 9 7m41 -7 -9 -7m9 7 -9 7M36 60l-7 -9m7 9 7 -9" fill="none" stroke-width="5"/><circle cx="36" cy="35" r="8" fill="#90b6bd"/>';
 else if(/tool|spindle|cut|wheel|energy|power/.test(n))art='<path d="M28 9h20v35L38 61 28 44z" fill="url(#metal)"/><path d="m28 23 20 8 -20 8 20 7" fill="none"/><path d="M11 57h13m28 0h13" fill="none"/>';
 else art='<path d="M10 29 36 13 65 27v27L39 69 10 54z" fill="url(#metal)"/><path d="m10 29 29 15 26 -17M39 44v25M25 21l29 15v25" fill="none"/>';
 return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#344650" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${art}</g>`;
}
export function processDiagram(raw:string,name:string,artwork?:string){
 const d=diagramData(raw,name),w=2200,h=1400;
 let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title desc"><title id="title">${esc(name)} — process knowledge diagram</title><desc id="desc">Source-derived process knowledge: inputs, outputs, parameters, steps, required capabilities and subsystems. Full source details are in the text view.</desc><defs><linearGradient id="paper" x2="0" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#eef0f1"/></linearGradient><linearGradient id="metal" x2="1" y2="1"><stop stop-color="#e7edf0"/><stop offset=".5" stop-color="#9aadb7"/><stop offset="1" stop-color="#56717f"/></linearGradient><linearGradient id="teal"><stop stop-color="#c4e2e3"/><stop offset=".6" stop-color="#5397a0"/><stop offset="1" stop-color="#315b67"/></linearGradient><filter id="shadow" x="-15%" y="-20%" width="140%" height="160%"><feDropShadow dx="4" dy="7" stdDeviation="6" flood-color="#263944" flood-opacity=".17"/></filter><marker id="arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L7 4L0 8" fill="#505961"/></marker></defs><style>text{font-family:'Arial Narrow',Arial,sans-serif;fill:#202831} .wire{fill:none;stroke:#596168;stroke-width:2.4;marker-end:url(#arrow)} .bold text{font-weight:700}</style><rect width="100%" height="100%" fill="#fcfcfb"/>`;
 const box=(x:number,y:number,bw:number,bh:number,r=20)=>`<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="${r}" fill="url(#paper)" stroke="#5c6064" stroke-width="2.5" filter="url(#shadow)"/>`;
 svg+='<g class="bold">'+textBlock('OMKAR Process Knowledge Page',65,85,2070,57)+'</g>'+textBlock('Inputs • Outputs • Parameters • Process Steps • Required Capabilities',65,147,2070,34);
 // Shared top strip with one gauge and a routed connector for each source parameter.
 const px=410,py=205,pw=1380,ph=140;
 const count=Math.max(1,d.parameters.length),cell=pw/count;
 d.parameters.forEach((p,i)=>{const x=px+(i+.5)*cell;svg+=`<path class="wire" d="M${x} ${py+ph}v20Q${x} 390 ${x+20} 390H${1040+i*13}Q${1060+i*13} 390 ${1060+i*13} 414v16"/>`;});
 svg+=box(px,py,pw,ph,17);
 d.parameters.forEach((p,i)=>{const x=px+i*cell; if(i)svg+=`<path d="M${x} 220v108" stroke="#d0d1d0"/>`;svg+=`<g transform="translate(${x+cell/2-42} 226)"><path d="M0 40a42 42 0 0 1 84 0H66a24 24 0 0 0 -48 0z" fill="${i%3===0?'url(#metal)':i%3===1?'#e8b797':'url(#teal)'}" stroke="#4b5359" stroke-width="3"/><path d="m42 38 25 -31 -18 35z" fill="#34424a"/><circle cx="42" cy="39" r="5" fill="#eef0ed" stroke="#34424a"/></g><g class="bold">`+textBlock(p.label.replace(/\s*\([^)]*\)/g,''),x+12,290,cell-24,20,2,p.label+': '+p.detail)+'</g>';});
 if(!d.parameters.length)svg+=textBlock('Parameters not documented',450,285,1200,25);
 const cx=650,cy=430,cw=900,ch=500;
 // Side connectors curve toward the central transformation panel, under the cards.
 const sides=(items:string[],x:number,input:boolean)=>{const available=items.length?items:['Not documented'];const spacing=Math.min(128,770/available.length);available.forEach((item,i)=>{const y=270+i*spacing,target=600+i*35;svg+=`<path class="wire" d="M${input?x+260:cx+cw} ${input?y+53:target}H${input?x+285:1830-i*10}Q${input?x+310:1850-i*10} ${input?y+53:target} ${input?x+310:1850-i*10} ${input?y+75:target-20}V${input?target-20:y+73}Q${input?x+310:1850-i*10} ${input?target:y+53} ${input?x+330:1870-i*10} ${input?target:y+53}H${input?cx:x-8}"/>`;svg+=box(x,y,260,106,30)+`<path d="M${x+95} ${y+18}v70" stroke="#bdc2c4"/>`+pictogram(item,x+12,y+17,.95)+'<g class="bold">'+textBlock(item.split(':')[0],x+107,y+38,143,22,3,item)+'</g>';});};
 sides(d.inputs,65,true);sides(d.outputs,1880,false);
 svg+=`<rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="21" fill="url(#paper)" stroke="#334651" stroke-width="13" filter="url(#shadow)"/><g class="bold">`+textBlock(name,cx+30,cy+57,cw-60,36,1)+'</g>';
 const sentence=d.description.match(/^.*?[.!?](?:\s|$)/)?.[0]||d.description;
 svg+=textBlock(sentence||'Definition not documented in the source.',cx+30,cy+103,cw-60,23,4,d.description);
 // Reserve separate vertical bands: description through y=627, art 660–890, caption 912.
 const safeArtwork=artwork && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(artwork);
 svg+=safeArtwork?`<image x="680" y="660" width="840" height="230" preserveAspectRatio="xMidYMid meet" href="${artwork}"/>`:`<g transform="translate(790 675) scale(.96 .77)">${processSchematic(name,0,0)}</g>`;
 svg+=textBlock(safeArtwork?'AI-generated process illustration · not independently verified':'Process schematic · not to scale',cx+32,cy+ch-18,800,15);
 // An uninterrupted chevron ribbon mirrors the supplied reference.
 const sy=940,sx=390,sw=1420,sh=225,stepCount=Math.max(1,d.steps.length),stepW=(sw-30)/stepCount;
 svg+=box(sx,sy,sw,sh,20)+'<g class="bold">'+textBlock('PROCESS STEPS',965,sy+34,500,29)+'</g>';
 d.steps.forEach((s,i)=>{const x=sx+15+i*stepW,y=sy+49;svg+=`<path d="M${x} ${y}h${stepW-17}l20 80 -20 80H${x}l${i?18:0} -80z" fill="${i%2?'#d1dcdf':'#dce4e6'}" stroke="#fff" stroke-width="3"/><g class="bold">`+textBlock(`${i+1}. ${s.label}`,x+18,y+24,stepW-32,19,3)+'</g>'+textBlock(s.detail,x+18,y+96,stepW-35,15,3);});
 if(!d.steps.length)svg+=textBlock('Process steps not documented',sx+25,sy+90,1300,25);
 const capW=sw/Math.max(1,d.capabilities.length);
 d.capabilities.forEach((c,i)=>{const x=sx+(i+.5)*capW;svg+=`<path d="M${x} 1165q-25 0 -25 30v8" fill="none" stroke="#596168" stroke-width="2"/>`+box(x-40,1197,80,80,17)+pictogram(c,x-36,1201,.95)+'<g class="bold">'+textBlock(c.split(':')[0],x-capW/2+7,1301,capW-14,18,3,c)+'</g>';});
 if(!d.capabilities.length)svg+=textBlock('Required capabilities not documented',sx,1250,1400,23);
 svg+=textBlock('Source-derived summary · Required capabilities / subsystems use source terminology · Engineering values and diagram labels have not been independently verified.',65,1380,2080,16);
 return svg+'</svg>';
}
