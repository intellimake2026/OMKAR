import {useState, type ReactNode} from 'react';
import Link from 'next/link';
import {capabilities} from '@/lib/capabilities';
import Image from 'next/image';
import {Box,PackageCheck,Gauge,Settings2,MoveRight} from 'lucide-react';
import {flowData} from '@/lib/flow-data';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import {normalizeMarkdown} from '@/lib/imported-content';
import type {Process} from '@/lib/processes';
function Text({body}:{body:string}){return <div className="markdown-document"><Markdown remarkPlugins={[remarkGfm,remarkMath]} rehypePlugins={[rehypeKatex]} skipHtml>{normalizeMarkdown(body)}</Markdown></div>;}
export type FlowRegion = 'inputs'|'outputs'|'parameters'|'steps'|'capabilities'|'other';
export function ProcessFlow({process,markdown,editor}:{process:Process;markdown:string;editor?:(region:FlowRegion)=>ReactNode}){
 const [imageMissing,setImageMissing]=useState(false);
 const {inputs,outputs,parameters:parameterItems,steps:stepItems,capabilities:capabilityItems}=flowData(markdown);
 const tile=(item:{label:string;body:string},i:number,kind:'input'|'output')=><details className="diagram-io" key={i}><summary>{kind==='input'?<Box aria-hidden="true"/>:<PackageCheck aria-hidden="true"/>}<span>{item.label}</span></summary><Text body={item.body}/></details>;
 return <div className="knowledge-sheet"><header className="sheet-heading"><h2>{process.name} — Process knowledge</h2><p>Inputs • Outputs • Parameters • Process steps • Required capabilities</p><small>Select a card to expand its details. Inputs are on the left, outputs on the right, and steps below the illustration. On smaller screens, sections stack in reading order.</small></header>
 <div className="diagram-board">
 <section className="diagram-parameters" aria-label="Parameters"><h3>Parameters</h3>{editor?.('parameters')}<div className="diagram-strip">{parameterItems.map((item,i)=><details key={i}><summary><Gauge aria-hidden="true"/><span>{item.label}</span></summary><Text body={item.body}/></details>)}{!parameterItems.length&&<p>Parameters not documented. See source details below.</p>}</div><div className="diagram-down" aria-hidden="true">↓ ↓ ↓</div></section>
 <section className="diagram-inputs" aria-label="Inputs"><h3>Inputs</h3>{editor?.('inputs')}{inputs.map((item,i)=>tile(item,i,'input'))}{!inputs.length&&<p>Not separately documented.</p>}</section>
 <section className="diagram-core"><h2>{process.name}</h2><p className="diagram-definition">{process.description}</p><figure>{imageMissing?<p className="source-note">No mechanism image is available. The complete process description is provided above.</p>:<Image onError={()=>setImageMissing(true)} unoptimized src={`/api/illustration/${process.slug}`} width={900} height={540} alt={`${process.name} process mechanism`}/>}{process.coreProfile&&<figcaption>Simplified process schematic · Not to scale</figcaption>}</figure></section>
 <section className="diagram-outputs" aria-label="Outputs"><h3>Outputs</h3>{editor?.('outputs')}{outputs.map((item,i)=>tile(item,i,'output'))}{!outputs.length&&<p>Not separately documented.</p>}</section>
 <section className="diagram-steps" aria-label="Process steps"><h3>Process steps</h3>{editor?.('steps')}<div className="diagram-strip">{stepItems.map((item,i)=><details key={i}><summary><span className="step-number">{i+1}</span><span>{item.label}</span><MoveRight aria-hidden="true"/></summary><Text body={item.body}/></details>)}{!stepItems.length&&<p>Steps not documented.</p>}</div></section>
 <section className="diagram-capabilities" aria-label="Required capabilities"><h3>Required capabilities</h3>{editor?.('capabilities')}<div className="diagram-strip">{capabilityItems.map((item,i)=><details key={i}><summary><Settings2 aria-hidden="true"/><span>{item.label}</span></summary><Text body={item.body}/>{capabilities.filter(c=>c.name.toLowerCase()===item.label.replace(/[:.]$/,'').toLowerCase()).map(c=><Link className="capability-detail-link" key={c.id} href={`/capabilities?capability=${c.id}#domain-details`}>Explore {c.name} →</Link>)}</details>)}{!capabilityItems.length&&<p>See source details for available capability information.</p>}</div></section>
 </div>
 </div>;
}
