import test from 'node:test';
import assert from 'node:assert/strict';
import {lessons,processIntros,learningSources,familyIntroductions} from '../lib/learning.ts';
import catalog from '../lib/generated/drive-catalog.json' with {type:'json'};

test('every current technical process has a beginner explanation',()=>{
 for(const slug of [...catalog.map(p=>p.slug),'milling','turning','casting','laser-cutting']){
  const intro=processIntros[slug];
  assert.ok(intro,slug);
  for(const field of ['simple','example','choose'])assert.ok(intro[field].length>20,`${slug}: ${field}`);
 }
});
test('learning path has specific methods, sources and explanatory quiz feedback',()=>{
 assert.equal(lessons.length,5);
 assert.equal(new Set(lessons.map(l=>l.slug)).size,5);
 for(const lesson of lessons){
  assert.ok(learningSources[lesson.source].url.startsWith('https://'));
  assert.ok(lesson.steps.length>=3);
  assert.ok(lesson.answers.some(a=>a.correct));
  assert.ok(lesson.answers.some(a=>!a.correct));
  for(const answer of lesson.answers)assert.ok(answer.feedback.length>30);
 }
 assert.match(lessons.find(l=>l.slug==='casting').name,/Sand/);
 assert.match(lessons.find(l=>l.slug==='3d-printing').name,/FFF/);
 assert.match(lessons.find(l=>l.slug==='welding').name,/MIG \/ MAG/);
 assert.equal(familyIntroductions.length,8);
 assert.equal(lessons.find(l=>l.slug==='3d-printing').record,undefined);
 assert.equal(lessons.find(l=>l.slug==='welding').record,undefined);
});
