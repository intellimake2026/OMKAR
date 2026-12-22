"use client";
import { useCatalog } from "./catalog-provider";
import { useState } from 'react';
import Link from 'next/link';

import { processCapabilityRequirements, machineCapabilityProvisions } from '@/lib/capabilities';


export function LibraryGraph() {
 const {processes,capabilities,machineModels,machineTypes}=useCatalog();
 const [slug,setSlug]=useState('drilling');
 const selected=processes.find(p=>p.slug===slug)!;
 const required=processCapabilityRequirements.filter(r=>r.processSlug===slug);
 const shared=processes.filter(p=>p.slug!==slug).map(p=>({process:p,ids:processCapabilityRequirements.filter(r=>r.processSlug===p.slug&&required.some(a=>a.capabilityId===r.capabilityId)).map(r=>r.capabilityId)})).filter(p=>p.ids.length);
 const connections=[
 {label:'can be performed using',items:machineTypes.filter(m=>m.process===slug).map(m=>({name:m.name,why:'The machine-type catalog explicitly links this equipment class to this process. A particular model still needs specification and configuration checks.',href:'/machines'}))},
 {label:'lists material',items:selected.materials.map(m=>({name:m,why:'This material is listed in the process record. Suitability depends on grade, tooling and operating conditions; this is not a verified compatibility match.',href:`/processes/${slug}`}))},
 {label:'can create / affect feature',items:selected.features.map(f=>({name:f,why:'This feature is listed in the process record. The listing does not establish achievable tolerances or model-level capability.',href:`/processes/${slug}`}))},
 {label:'shares required capabilities with',items:shared.map(({process,ids})=>({name:process.name,why:`Shared documented requirements: ${ids.map(id=>capabilities.find(c=>c.id===id)?.name??id).join(', ')}. Shared requirements do not make the processes interchangeable.`,href:`/processes/${process.slug}`}))},
 ];
 return <section className="process-detail-section"><h2>Three connected libraries</h2><p>Process Library → requires → Capability Library → offered by → Machine Library</p><label>Explore a process <select value={slug} onChange={e=>setSlug(e.target.value)}>{processes.map(p=><option key={p.slug} value={p.slug}>{p.name}</option>)}</select></label><div className="library-graph"><article><small>Process library</small><h3><Link href={`/processes/${slug}`}>{selected.name}</Link></h3><p>Inputs · Outputs · Parameters · Steps · Required capabilities</p></article><div aria-hidden="true">requires →</div><article><small>Capability library</small><h3>Required functions</h3>{required.length?<ul>{required.map(r=><li key={r.capabilityId}><Link href={`/capabilities?capability=${r.capabilityId}`}>{capabilities.find(c=>c.id===r.capabilityId)?.name}</Link><details><summary>Evidence</summary><p>{r.evidence}</p><Link href={`/processes/${slug}#required-capabilities`}>View source requirements</Link></details></li>)}</ul>:<p>No normalized relationships documented yet. This does not mean no capabilities are required.</p>}</article><div aria-hidden="true">offered by →</div><article><small>Machine library</small><h3>Machine models</h3>{machineCapabilityProvisions.filter(m=>required.some(r=>r.capabilityId===m.capabilityId)).map(m=><p key={`${m.machineModelId}-${m.capabilityId}`}>{machineModels.find(model=>model.id===m.machineModelId)?.name}</p>)}{!machineCapabilityProvisions.some(m=>required.some(r=>r.capabilityId===m.capabilityId))&&<p>No documented model-level offerings for these relationships yet.</p>}<Link href="/machines">Browse machine types</Link></article></div><h3>Why are these connected?</h3><p>Open a relationship to see what the source data says. Missing links mean missing documentation, not impossibility.</p><div className="learning-grid">{connections.map(group=><section key={group.label}><h4>{selected.name} → {group.label}</h4>{group.items.length?group.items.map(item=><details key={item.name} className="relationship-detail"><summary>{item.name}</summary><p>{item.why}</p><Link href={item.href}>View source record →</Link></details>):<p>No relationship documented yet.</p>}</section>)}</div><p className="source-note">Relationships are partial and source-derived, not verified compatibility matches. Engineering values and diagram labels have not been independently verified.</p></section>;
}
