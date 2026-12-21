"use client";
import { useEffect,useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { reviewKinds, reviewLabels, type ReviewKind } from '@/lib/review-changes';
type Report={id:string;page_path:string;message:string;status:string;admin_note:string};

export function MemberTools(){
 const path=usePathname();
 const processPage=/^\/processes\/[a-z0-9-]+$/.test(path);
 const [admin,setAdmin]=useState(false);
 const [open,setOpen]=useState(false);
 const [message,setMessage]=useState('');
 const [kind,setKind]=useState<ReviewKind|'note'>('note');
 const [status,setStatus]=useState('');
 const [busy,setBusy]=useState(false);
 const [reports,setReports]=useState<Report[]>([]);
 useEffect(()=>{fetch('/api/session').then(r=>r.json()).then(u=>setAdmin(!!u.admin)).catch(()=>{});},[]);
 async function load(){const res=await fetch('/api/reports');if(res.ok)setReports(await res.json());}
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();
  const form=e.currentTarget;
  const fields=new FormData(form);
  setBusy(true);
  try{
   const change=kind==='note'?undefined:{kind,field:fields.get('field'),before:fields.get('before'),after:fields.get('after')};
   const res=await fetch('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message,page_path:window.location.pathname,proposed_change:change})});
   const body=await res.json().catch(()=>({}));
   if(!res.ok)throw new Error(body.error||'Unable to submit request.');
   setStatus('Request submitted for admin review.');setKind('note');setMessage('');form.reset();await load();
  }catch(e){setStatus(e instanceof Error?e.message:'Unable to submit request.');}
  finally{setBusy(false);}
 }
 return <><div className="member-tools">{admin&&<Link href="/admin">Admin dashboard</Link>}
  <button onClick={()=>{setOpen(true);void load();}}>Report an issue</button>
  <button onClick={async()=>{await fetch('/api/auth/logout',{method:'POST'});window.location.assign('/login');}}>Sign out</button>
 </div>{open&&<div className="dialog-backdrop"><section className="dialog report-dialog" role="dialog" aria-modal="true" aria-labelledby="report-heading">
  <button className="close-account" autoFocus onClick={()=>setOpen(false)} aria-label="Close report form">×</button>
  <h2 id="report-heading">Suggest a correction</h2><p>This request includes the current page address.</p>
  <form onSubmit={submit}>
   <label>Change type<select value={kind} onChange={e=>setKind(e.target.value as ReviewKind|'note')}>
    <option value="note">General report</option>{reviewKinds.map(k=><option key={k} value={k}>{reviewLabels[k]}</option>)}
   </select></label>
   {kind!=='note'&&<label>Section or item{processPage?<select required name="field" defaultValue="Full Overview"><option>Full Overview</option><option>Description</option><option>Process document</option></select>:<input name="field" required maxLength={200} placeholder="Section name"/>}</label>}
   {(kind==='edit'||kind==='remove')&&<label>{kind==='remove'?'Text to remove':'Current text'}<textarea name="before" required maxLength={5000}/></label>}
   {(kind==='edit'||kind==='add')&&<label>{kind==='add'?'Text to add':'Replacement text'}<textarea name="after" required maxLength={5000}/></label>}
   <label>What should be corrected and why?<textarea required minLength={10} maxLength={5000} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Describe the issue and include supporting evidence or a source link."/></label>
   <button className="orange-button" disabled={busy}>{busy?'Submitting…':'Submit correction request'}</button>
  </form><p role="status">{status}</p><h3>{admin?"Recent correction requests":"Your recent requests"}</h3>
  {reports.map(r=><article key={r.id}><p>{r.message}</p><small>{r.status} · {r.page_path}</small>{r.admin_note&&<p>Admin response: {r.admin_note}</p>}</article>)}
 </section></div>}</>;
}
