"use client";
import { useCatalog } from './catalog-provider';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { LibraryGraph } from './library-graph';
import {manufacturingRequirements} from '@/lib/manufacturing-requirements';

import { familyIntroductions, lessons, processIntros } from '@/lib/learning';

type Entry={name:string;text:string;href:string;image?:string;keywords?:string};
export function KnowledgeSearch() {
 const {processes,capabilities,machineTypes,machineModels}=useCatalog();
 const [view,setView]=useState<'search'|'graph'>('search');
 const [query,setQuery]=useState('');
 useEffect(()=>{const params=new URLSearchParams(window.location.search);setQuery(params.get('q')??'');if(params.get('view')==='graph')setView('graph');},[]);
 const q=query.trim().toLowerCase();
 const materials=Array.from(new Set(processes.flatMap(p=>p.materials)));
 const groups:{title:string;entries:Entry[]}[]=[
  {title:'Processes',entries:processes.map(p=>({name:p.name,text:processIntros[p.slug]?.simple??p.summary,keywords:`${(p.aliases??[]).join(', ')} ${manufacturingRequirements.filter(r=>r.slugs.includes(p.slug)).map(r=>r.name).join(', ')} ${p.features.join(', ')} ${p.description} ${p.materials.join(', ')}`,href:`/processes/${p.slug}`,image:`/api/illustration/${p.slug}`}))},
  {title:'Introductory lessons',entries:lessons.map(l=>({name:l.name,text:`${l.what} ${l.record?'Technical record also available.':'Introductory lesson only; no full technical record yet.'}`,href:`/learn/${l.slug}`}))},
  {title:'Capabilities',entries:capabilities.map(c=>({name:c.name,text:c.description,href:`/capabilities?capability=${c.id}`}))},
  {title:'Machines',entries:[...machineTypes.map(m=>({name:m.name,text:`Machine Type · ${m.text}`,href:'/machines'})),...machineModels.map(m=>({name:`${m.manufacturer} ${m.name}`,text:`Machine Model · ${m.configuration}`,href:'/machines'}))]},
  {title:'Materials',entries:materials.map(m=>({name:m,text:'See process records that list this material. Listings are not verified compatibility guarantees.',href:`/processes?q=${encodeURIComponent(m)}`}))},
 ];
 const filtered=groups.map(g=>({...g,entries:g.entries.filter(e=>`${e.name} ${e.text} ${e.keywords??''}`.toLowerCase().includes(q))}));
 return <section className="portal-section knowledge-explorer"><h1>Knowledge Explorer</h1><p>Processes • Capabilities • Machines • Materials</p><div className="imported-view"><button aria-pressed={view==='search'} onClick={()=>setView('search')}>Search libraries</button><button aria-pressed={view==='graph'} onClick={()=>setView('graph')}>Explore relationships</button></div>{view==='graph'?<LibraryGraph/>:<><label className="portal-search"><input aria-label="Search manufacturing knowledge" placeholder="Try milling, aluminum or positioning…" value={query} onChange={e=>setQuery(e.target.value)}/></label>{!q&&<section><h2>Not sure what to search?</h2><div className="learning-next">{['milling','turning','casting','drilling','printing','welding'].map(s=><button key={s} onClick={()=>setQuery(s)}>{s.charAt(0).toUpperCase()+s.slice(1)}</button>)}</div><h2>Browse by process family</h2><div className="learning-grid">{familyIntroductions.map(([name,text,family])=><Link className="search-entry" key={name} href={`/processes?family=${encodeURIComponent(family)}`}><strong>{name}</strong><p>{text}</p></Link>)}</div></section>}<p role="status">{q?`${filtered.reduce((n,g)=>n+g.entries.length,0)} results for “${query}”`:'Browse the collections below, or choose a starting topic.'}</p>{filtered.map(g=><section className="process-detail-section" key={g.title}><h2>{g.title} ({g.entries.length})</h2>{g.entries.length?<div className="search-results">{g.entries.map(e=><Link className="search-entry" key={e.name} href={e.href}>{e.image&&<Image unoptimized src={e.image} alt="" width={240} height={150}/>}<div><strong>{e.name}</strong><p>{e.text}</p><small>{g.title==='Introductory lessons'?'Introductory content · awaiting review':'Library entry · consult the source record'} →</small></div></Link>)}</div>:<p>No matching entries in this collection. Coverage is incomplete; this does not mean the process or material does not exist.</p>}</section>)}</>}</section>;
}
