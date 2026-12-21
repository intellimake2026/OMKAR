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
