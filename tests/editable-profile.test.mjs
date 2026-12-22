import test from 'node:test';
import assert from 'node:assert/strict';
import {editableSections,joinEditableSections} from '../lib/editable-profile.ts';
test('section fields preserve source exactly, including tables, units and line endings',()=>{
 for(const source of ['Intro\r\n# Drilling\r\n\r\n### Inputs\r\n| Name | Unit |\r\n| -- | -- |\r\n| Feed | mm/rev |\r\n### Steps\r\n1. Clamp\r\n','Text without a heading.','### Parameters\n\n### Parameters\nTwo sections\n'])assert.equal(joinEditableSections(editableSections(source)),source);
});
test('editing one box preserves unrelated text',()=>{const source='# Name\nIntro\n### Inputs\nSteel\n### Outputs\nHole\n';const sections=editableSections(source);sections[1].body='Aluminum\n';assert.equal(joinEditableSections(sections),'# Name\nIntro\n### Inputs\nAluminum\n### Outputs\nHole\n');});

test('editing a box without a trailing newline keeps the following heading separate',()=>{const sections=editableSections('### Inputs\nSteel\n### Outputs\nHole\n');sections[0].body='Aluminum';assert.equal(joinEditableSections(sections),'### Inputs\nAluminum\n### Outputs\nHole\n');sections[0].body='';assert.equal(editableSections(joinEditableSections(sections))[1].heading,'Outputs');});
