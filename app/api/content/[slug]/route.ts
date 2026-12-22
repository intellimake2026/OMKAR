import {validDiagram,diagramMarkdown} from '@/lib/diagram-document';
import { catalogMarkdown } from '@/lib/catalog-markdown';
import { managedEntry } from '@/lib/managed-content';
import {findProcess} from '@/lib/find-process';
import { getR2Text } from '@/lib/r2';
import { normalizeMarkdown } from '@/lib/imported-content';
export const runtime = 'nodejs';
export async function GET(request: Request, { params }: { params: Promise<{slug:string}> }) {
  
  const {slug} = await params;
  const process = await findProcess(slug);
  if (!process) return new Response('Not found', { status:404 });
  try {
    const edited = await managedEntry(`process:${slug}`);
    const text = edited?.data.markdown ?? (process.sourceKey ? await getR2Text(process.sourceKey) : catalogMarkdown(process));
    if (!text) return new Response('Content temporarily unavailable', { status:503 });
    if (new URL(request.url).searchParams.has('download')) return new Response(validDiagram(edited?.data.diagram)?diagramMarkdown(edited.data.diagram)+'\n\n---\n# Original source document (may predate diagram edits)\n\n'+text:text, { headers: { 'Content-Type':'text/markdown; charset=utf-8', 'Content-Disposition':`attachment; filename="${slug}.md"`, 'X-Content-Type-Options':'nosniff' } });
    return Response.json({markdown:normalizeMarkdown(text),diagram:validDiagram(edited?.data.diagram)?edited.data.diagram:null,version:edited?.version??0}, {headers:{'Cache-Control':'private, no-store'}});
  } catch {
    console.error('R2 document read failed', {slug});
    return new Response('Content temporarily unavailable', {status:503});
  }
}
