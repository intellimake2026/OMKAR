"use client";
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { processFamilies } from '@/lib/review-changes';

export function AddProcessForm(){
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('');
 const [error,setError]=useState(false);
 async function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault();
  const form=event.currentTarget;
  const fields=new FormData(form);
  setBusy(true);setStatus('');setError(false);
  try{
   const response=await fetch('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
    page_path:'/processes',
    message:fields.get('evidence'),
    proposed_change:{kind:'add',scope:'new-process',field:fields.get('name'),after:fields.get('overview'),family:fields.get('family')},
   })});
   const payload=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(payload.error||'Could not submit the process.');
   form.reset();setStatus('Process proposal sent for admin review. It is not published yet.');
  }catch(e){setError(true);setStatus(e instanceof Error?e.message:'Could not submit the process.');}
  finally{setBusy(false);}
 }
 return <section className="process-detail-section process-proposal" id="add-process">
  <h2>Add Process</h2><p>Propose a new process for the library. An administrator reviews it before it can be published.</p>
  <form onSubmit={submit}>
   <label>Process name<input required maxLength={200} name="name" /></label>
   <label>Process family<select required name="family" defaultValue=""><option value="" disabled>Choose a family</option>{processFamilies.map(f=><option key={f} value={f}>{f}</option>)}</select></label>
   <label>Full Overview<textarea required maxLength={5000} name="overview" placeholder="Describe how it works, typical uses, and the process family." /></label>
   <label>Sources and notes<textarea required minLength={10} maxLength={5000} name="evidence" placeholder="Include a reference, page number, or source link the reviewer can check." /></label>
   <button className="orange-button" disabled={busy}><Plus size={16} />{busy?'Submitting…':'Submit for review'}</button>
  </form>
  {status&&<p role={error?'alert':'status'}>{status}</p>}
 </section>;
}
