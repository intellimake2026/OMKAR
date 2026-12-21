import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseReviewChange } from '../lib/review-changes.ts';

test('normalizes additions, removals and edits without discarding line breaks', () => {
 assert.deepEqual(parseReviewChange({kind:'add',field:'  Face milling  ',after:' First\nSecond '}),{kind:'add',field:'Face milling',after:'First\nSecond'});
 assert.deepEqual(parseReviewChange({kind:'remove',field:'Full Overview',before:'Incorrect detail'}),{kind:'remove',field:'Full Overview',before:'Incorrect detail'});
 assert.deepEqual(parseReviewChange({kind:'edit',field:'Full Overview',before:'Prior',after:'Next'}),{kind:'edit',field:'Full Overview',before:'Prior',after:'Next'});
});
test('rejects missing, contradictory, oversized, and no-op comparisons', () => {
 for (const change of [null, {}, {kind:'add',field:'',after:'New'}, {kind:'add',field:'Tip',before:'Old',after:'New'},
  {kind:'remove',field:'Tip',before:'X'.repeat(5001)}, {kind:'edit',field:'Tip',before:'Same ',after:' Same'}]) {
  assert.equal(parseReviewChange(change),undefined);
 }
});

test('approval applies only current, unambiguous text and does not double-add', async () => {
 const { applyReviewChange }=await import('../lib/review-changes.ts');
 assert.equal(applyReviewChange('Alpha. Old. Omega.',{kind:'edit',field:'Full Overview',before:'Old',after:'New'}),'Alpha. New. Omega.');
 assert.equal(applyReviewChange('Alpha. Obsolete',{kind:'remove',field:'Full Overview',before:'Obsolete'}),'Alpha.');
 assert.equal(applyReviewChange('Alpha',{kind:'add',field:'Full Overview',after:'New'}),'Alpha\n\nNew');
 assert.equal(applyReviewChange('New',{kind:'edit',field:'Full Overview',before:'Old',after:'Replacement'}),undefined);
 assert.equal(applyReviewChange('Old Old',{kind:'remove',field:'Full Overview',before:'Old'}),undefined);
 assert.equal(applyReviewChange('New',{kind:'add',field:'Full Overview',after:'New'}),undefined);
});
