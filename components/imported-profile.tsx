"use client";
import {type DiagramDocument} from '@/lib/diagram-document';
import {DiagramDocumentView} from './diagram-document';
import { useCatalog } from "./catalog-provider";
import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { EditableProcess } from './editable-process';
import { ProcessKnowledge } from './process-knowledge';
import { BookOpen, Download, Image as ImageIcon } from 'lucide-react';
import { type Process } from '@/lib/processes';

export function ImportedProfile({process}:{process:Process}) {
 const {processes}=useCatalog();
 const [diagram,setDiagram]=useState<DiagramDocument|null>(null);
 const [editing,setEditing]=useState(false);
 const [markdown,setMarkdown]=useState('');
 const [error,setError]=useState(false);
 const [diagramError,setDiagramError]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [view,setView]=useState<'text'|'images'|'boxes'>('boxes');
 useEffect(()=>{
  const controller=new AbortController();
  setError(false);setDiagramError(false);setMarkdown('');setDiagram(null);setEditing(false);
  fetch(`/api/content/${process.slug}`,{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error('Unavailable');
   const data=await response.json();setMarkdown(data.markdown);setDiagram(data.diagram??null);
  }).catch(e=>{if(e.name!=='AbortError')setError(true);});
  return ()=>controller.abort();
 },[process.slug,attempt]);
 return <section className="imported-profile"><aside className="imported-nav"><h2><BookOpen size={17}/> Process library</h2>{processes.map(p=><Link key={p.slug} href={`/processes/${p.slug}`} aria-current={p.slug===process.slug?'page':undefined}>{p.name}</Link>)}</aside><article className="imported-article"><div className="imported-heading"><div><span className="orange-label">{process.group}</span><h1>{diagram?.title??process.name}</h1><p>{process.summary}</p></div><a href={`/api/content/${process.slug}?download=1`} className="orange-button"><Download size={15}/> Download Markdown</a></div><p className="source-note">{process.coreProfile?'Source-backed educational draft · Not independently reviewed. Process settings and machine-model limits require job-specific qualification.':'Imported source profile · Engineering values and diagram labels have not been independently verified.'}</p><nav className="profile-jumps" aria-label="On this page"><a href="#technical-profile">Technical Profile</a><Link href={`/compare?process=${process.slug}`}>Compare processes →</Link><Link className="add-process-button" href={`/processes/new?family=${encodeURIComponent(process.family==='Formative Manufacturing'?'Casting':process.family)}`}>+ Add new process</Link></nav><section id="technical-profile" className="profile-section"><h2>Technical Profile</h2><div className="imported-view" role="group" aria-label="Technical profile view"><button disabled={editing} onClick={()=>setView('boxes')} aria-pressed={view==='boxes'}>Summary</button><button disabled={editing} onClick={()=>setView('text')} aria-pressed={view==='text'}><BookOpen size={17}/> Full details</button><button disabled={editing} onClick={()=>setView('images')} aria-pressed={view==='images'}><ImageIcon size={17}/> Diagram</button></div>{view==='boxes'?(error?<p role="alert">Unable to load the source text. <button onClick={()=>setAttempt(v=>v+1)}>Retry</button></p>:!markdown?<p role="status">Loading information…</p>:<EditableProcess process={process} markdown={markdown} diagram={diagram} onSaved={setDiagram} onEditingChange={setEditing}/>):view==='images'?<div className="imported-gallery"><figure>{diagram?<DiagramDocumentView value={diagram}/>:diagramError?<p role="alert">The diagram could not be loaded. Please use Full details to read the source, or reload to retry.</p>:<a href={`/api/diagram/${process.slug}`} target="_blank" rel="noreferrer"><Image unoptimized onError={()=>setDiagramError(true)} src={`/api/diagram/${process.slug}`} alt={`${process.name}: inputs, parameters, outputs, process steps and required capabilities derived from Markdown`} width={2200} height={1400} sizes="100vw"/></a>}<figcaption>Current published diagram; original source images are listed below. Open full size to read the summary; the Full details tab retains complete source details. <a href={`/api/diagram/${process.slug}?download=1`}>Download SVG</a></figcaption></figure><details><summary>Original source images ({process.images?.length??0})</summary>{process.images?.length?process.images.map((img,i)=><figure key={img.key}><a href={`/api/media/${process.slug}/${i}`} target="_blank" rel="noreferrer"><Image unoptimized src={`/api/media/${process.slug}/${i}`} alt={img.title} width={1408} height={768} sizes="(max-width:760px) 100vw, 75vw"/></a><figcaption>{img.title} · <a href={`/api/media/${process.slug}/${i}`} target="_blank" rel="noreferrer">Open full size</a></figcaption></figure>):<p className="source-note">No original image was supplied for this process.</p>}</details></div>:<>{error?<div className="content-error" role="alert"><h2>Unable to load this document</h2><p>The source is temporarily unavailable. Please try again.</p><button className="orange-button" onClick={()=>setAttempt(v=>v+1)}>Retry</button></div>:!markdown?<p role="status">Loading process profile…</p>:<>{diagram&&<><DiagramDocumentView value={diagram}/><h3>Original source document</h3><p>This source is retained for provenance and may predate edits to the diagram above.</p></>}<ProcessKnowledge process={process} markdown={markdown}/></>}</>}</section><div className="imported-related" id="related-processes"><h2>Related processes</h2><div className="related-links">{process.related?.map(slug=><Link href={`/processes/${slug}`} key={slug}>{processes.find(p=>p.slug===slug)?.name}</Link>)}</div></div></article></section>;
}
