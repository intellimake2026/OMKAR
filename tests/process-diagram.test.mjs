import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {diagramData,processDiagram} from '../lib/process-diagram.ts';
const md=readFileSync(new URL('./fixtures/drilling.md',import.meta.url),'utf8');
test('drilling diagram uses its own complete section collections',()=>{
 const d=diagramData(md,'Drilling');
 assert.equal(d.inputs.length,6);assert.equal(d.outputs.length,4);assert.equal(d.steps.length,8);assert.equal(d.capabilities.length,8);assert.equal(d.parameters.length,7);
 assert.match(d.description,/rotating cutting tool/);
 assert.match(processDiagram(md,'Drilling'),/Coolant Pressure/);
 assert.doesNotMatch(processDiagram(md,'Drilling'),/Abrasive Jet/);
});
test('edits regenerate labels and markup cannot execute',()=>{
 const svg=processDiagram(md.replace('Cutting Speed','Changed parameter'),'Unsafe <script>alert(1)</script>');
 assert.match(svg,/Changed parameter/);assert.doesNotMatch(svg,/<script>/);assert.match(svg,/&lt;script&gt;/);
 assert.match(processDiagram('','Empty'),/not documented/);
});
test('table-based parameters retain units and ranges',()=>{
 const d=diagramData('### 3. Parameters\n| Parameter | Unit | Description |\n| --- | --- | --- |\n| **Wheel Speed** | m/s | 25–45 |\n','Grinding');
 assert.equal(d.parameters[0].label,'Wheel Speed');assert.match(d.parameters[0].detail,/m\/s · 25–45/);
});
test('all available imported profiles yield every major section',{skip:!existsSync('V2')},()=>{
 for(const file of readdirSync('V2').filter(f=>f.endsWith('.md'))){const d=diagramData(readFileSync('V2/'+file,'utf8'),file);for(const field of ['inputs','outputs','parameters','steps','capabilities'])assert.ok(d[field].length>0,`${file}: ${field}`);assert.equal(d.steps.length,8);assert.equal(d.capabilities.length,8);}
});
test('artwork is self-contained and rejects external or injected image sources',()=>{
 const png='data:image/png;base64,iVBORw0KGgo=';
 assert.ok(processDiagram(md,'Drilling',png).includes(`href="${png}"`));
 assert.doesNotMatch(processDiagram(md,'Drilling','https://untrusted.example/image.png'),/<image /);
 assert.doesNotMatch(processDiagram(md,'Drilling','data:image/png;base64,\" onload=\"evil'),/<image /);
});
test('all imported and legacy process pages have illustration assets',()=>{
 const manifest=JSON.parse(readFileSync('assets/process-illustrations/prompts.json','utf8'));
 const catalog=JSON.parse(readFileSync('lib/generated/drive-catalog.json','utf8'));
 const slugs=[...catalog.map(p=>p.slug),'turning','milling','casting','laser-cutting'];
 for(const slug of slugs){assert.ok(manifest.illustrations.some(a=>a.file===`${slug}.png`),slug);assert.ok(existsSync(`assets/process-illustrations/${slug}.png`),slug);}
 assert.equal(new Set(manifest.illustrations.map(a=>a.file)).size,19);
});
