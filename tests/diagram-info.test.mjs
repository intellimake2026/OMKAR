import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diagramInformation, diagramStepsFromProfile } from '../lib/diagram-info.ts';

const process={name:'Fixture forming',description:'Stock is formed between dies.',materials:['Steel','steel','Aluminum'],sourceFile:'Fixture profile'};
const image={title:'Tool position',key:'diagram-one',source:'Contributed image'};
const markdown='### 1. Process Overview\nA simple profile.\n\n### 2. Process Steps\n1. **Place stock** in the die.\n   1. A nested step is not a separate stage.\n2. Remove part.\n### 3. Measurements\n1. Read the gauge.';

test('legacy figures explain the process without inventing a label transcript',()=>{
 const info=diagramInformation(process,image,markdown);
 assert.deepEqual(info.labels,[]);
 assert.deepEqual(info.steps,['Place stock in the die.','Remove part.']);
 assert.deepEqual(info.materials,['Steel','Aluminum']);
 assert.match(info.sourceNote,/not been independently verified/);
 assert.equal(diagramInformation(process,{...image,source:''},markdown).source,'Fixture profile');
 assert.deepEqual(diagramStepsFromProfile('### 1. Measurements\n1. Gauge part'),[]);
});

test('typed illustration-specific metadata takes precedence over profile and alt-text fallback',()=>{
 const local={...image,localSrc:'/diagrams/forming.jpeg',alt:'Fixture schematic showing Wrong, Generic.',details:{labels:['Upper die','Stock'],steps:['Close the dies.'],notes:'The arrow shows travel.'}};
 const info=diagramInformation({...process,bundledMarkdown:markdown},local,markdown);
 assert.deepEqual(info.labels,['Upper die','Stock']);
 assert.deepEqual(info.steps,['Close the dies.']);
 assert.equal(info.notes,'The arrow shows travel.');
 assert.match(info.sourceNote,/not to scale/);
});

test('the older generated caption format recovers exact label names without affecting legacy figures',()=>{
 const legacy={...image,alt:'Fixture schematic showing Upper die, Stock.'};
 assert.deepEqual(diagramInformation(process,legacy,markdown).labels,[]);
 assert.deepEqual(diagramInformation({...process,bundledMarkdown:markdown},{...legacy,localSrc:'/local.jpg'},'').labels,['Upper die','Stock']);
});
