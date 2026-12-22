import {findProcess} from './find-process';
import {managedEntry} from './managed-content';
import {catalogMarkdown} from './catalog-markdown';
import {getR2Text} from './r2';
import {initialDiagram,validDiagram} from './diagram-document';
export async function processEdit(slug:string){
 const process=await findProcess(slug);if(!process)return null;
 const entry=await managedEntry(`process:${slug}`);
 const markdown=entry?.data.markdown??(process.sourceKey?await getR2Text(process.sourceKey):catalogMarkdown(process));
 if(!markdown)throw new Error('Source unavailable');
 const effective={...process,...entry?.data};
 return {key:`process:${slug}`,version:entry?.version??0,diagram:validDiagram(entry?.data.diagram)?entry.data.diagram:initialDiagram(effective,markdown),data:entry?.data??{}};
}
