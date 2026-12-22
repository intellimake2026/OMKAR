import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {profileSections} from '@/lib/profile-sections';
import type {Process} from '@/lib/processes';
export function ProfileReferences({process,markdown,loading,error}:{process:Process;markdown:string;loading:boolean;error:boolean}){
 const sections=profileSections(markdown).filter(s=>/reference|evidence|source|review status/i.test(s.title));
 return <section id="references" className="profile-section profile-references"><h2>References</h2><p className="source-note">{process.coreProfile?'Source-backed educational draft · Not independently reviewed.':'Imported source profile · Engineering values and diagram labels have not been independently verified.'}</p>{loading?<p role="status">Loading source references…</p>:error?<p>References are temporarily unavailable. Retry loading the technical profile.</p>:sections.length?sections.map(s=><section key={s.title}><h3>{s.title}</h3><div className="markdown-document"><Markdown remarkPlugins={[remarkGfm]} skipHtml>{s.body}</Markdown></div></section>):<p>No separate reference list is documented in this profile. Consult the complete source before relying on technical claims.</p>}<a href={`/api/content/${process.slug}?download=1`}>Download Markdown source</a></section>;
}
