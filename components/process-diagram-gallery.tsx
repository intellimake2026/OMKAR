'use client';
import Image from 'next/image';
import { useState } from 'react';
import { diagramInformation } from '@/lib/diagram-info';
import type { Process } from '@/lib/processes';

function DiagramImage({src,alt}:{src:string;alt:string}){
 const [failed,setFailed]=useState(false);
 return failed
  ? <p className="diagram-image-unavailable" role="status">This image couldn’t load. Its reading guide is below.</p>
  : <a href={src} target="_blank" rel="noreferrer"><Image unoptimized src={src} alt={alt} width={1408} height={768} sizes="(max-width:760px) 100vw, 75vw" onError={()=>setFailed(true)}/></a>;
}

export function ProcessDiagramGallery({process,markdown,showText}:{process:Process;markdown:string;showText:()=>void}){
 return <div role="region" className="imported-gallery" aria-label={`${process.name} diagrams`}>
  {!process.images?.length&&<section className="diagram-guide" aria-label="No diagram available">
   <h2>No diagram supplied</h2>
   <p>{process.description||'There is no illustration or process description available for this entry yet.'}</p>
   <button className="orange-button" onClick={showText}>View Full Overview</button>
  </section>}
  {process.images?.map((image,index)=>{
   const src=image.localSrc??`/api/media/${process.slug}/${image.mediaIndex??index}`;
   const info=diagramInformation(process,image,markdown);
   return <figure key={image.key}>
    <DiagramImage key={src} src={src} alt={image.alt??image.title}/>
    <figcaption className="diagram-caption">
     <div className="diagram-caption-title"><h2>{image.title}</h2><a href={src} target="_blank" rel="noreferrer" aria-label={`Open full size: ${image.title}`}>Open full size</a></div>
     <section className="diagram-guide" aria-label="Diagram reading guide">
      {info.description&&<><h3>What changes</h3><p>{info.description}</p></>}
      {info.notes&&<p>{info.notes}</p>}
      {info.labels.length>0?<><h3>Labels in this diagram</h3><ul className="diagram-labels">{info.labels.map(label=><li key={label}>{label}</li>)}</ul></>
       :<p className="diagram-caveat">No verified text transcript is available for the labels in this image.</p>}
      {info.steps.length>0&&<><h3>{info.original?'Process sequence':'Process sequence from the profile'}</h3><ol>{info.steps.map(step=><li key={step}>{step}</li>)}</ol></>}
      {info.materials.length>0&&<p><strong>Typical materials:</strong> {info.materials.join(', ')}.</p>}
      <p className="diagram-caveat"><strong>Source:</strong> {info.source&&<>{info.source}. </>}{info.sourceNote} {info.reference&&<a href={info.reference} target="_blank" rel="noreferrer">Technical reference</a>}</p>
     </section>
    </figcaption>
   </figure>;
  })}
 </div>;
}
