import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Judge, mapWords, toUnits, worst } from './judge.ts';
import { diffUnits } from './align.ts';

const V = [31, 32, 33, 34, 35, 36];
// three made-up words of consonant/vowel units
const W = [
  { forms: [[2, 31, 3, 32, 4]], stoppableAfter: true },
  { forms: [[5, 33, 6, 34]], stoppableAfter: true },
  { forms: [[7, 31, 8, 35, 9, 31]], stoppableAfter: true },
];
const flat = (...ws: number[][]) => ws.flat();

test('diff counts edits and tells vowel-only ones apart', () => {
  assert.deepEqual(diffUnits([2, 31, 3], [2, 31, 3], new Set(V)), { distance: 0, vowelOnly: false });
  assert.deepEqual(diffUnits([2, 32, 3], [2, 31, 3], new Set(V)), { distance: 1, vowelOnly: true });
  assert.equal(diffUnits([2, 31, 9], [2, 31, 3], new Set(V)).vowelOnly, false);
});

test('a clean recitation marks every word correct', () => {
  const j = new Judge(W, V);
  const u = flat(W[0].forms[0], W[1].forms[0], W[2].forms[0]);
  j.update(u, u.length, true);
  assert.deepEqual(j.results.map((r) => r.status), ['correct', 'correct', 'correct']);
});

test('unsettled units are not judged', () => {
  const j = new Judge(W, V);
  const u = flat(W[0].forms[0], W[1].forms[0]);
  j.update(u, 3);
  assert.equal(j.results[0].status, 'pending');
  j.update(u, u.length);
  assert.equal(j.results[0].status, 'correct');
});

test('a wrong consonant is a mistake, a wrong vowel only when harakat is on', () => {
  const bad = [2, 31, 3, 32, 4, 5, 33, 20, 34, ...W[2].forms[0]];
  const j = new Judge(W, V);
  j.update(bad, bad.length, true);
  assert.deepEqual(j.results.map((r) => r.status), ['correct', 'wrong', 'correct']);

  const vowel = [2, 31, 3, 32, 4, 5, 31, 6, 34, ...W[2].forms[0]];
  const loose = new Judge(W, V);
  loose.update(vowel, vowel.length, true);
  assert.equal(loose.results[1].status, 'correct');
  const strict = new Judge(W, V, { harakat: true });
  strict.update(vowel, vowel.length, true);
  assert.equal(strict.results[1].status, 'harakah');
});

test('a skipped word is missed', () => {
  const u = flat(W[0].forms[0], W[2].forms[0]);
  const j = new Judge(W, V);
  j.update(u, u.length, true);
  assert.deepEqual(j.results.map((r) => r.status), ['correct', 'missed', 'correct']);
});

test('going back over a word is not a mistake', () => {
  const u = flat(W[0].forms[0], W[1].forms[0], W[0].forms[0], W[1].forms[0], W[2].forms[0]);
  const j = new Judge(W, V);
  j.update(u, u.length, true);
  assert.deepEqual(j.results.map((r) => r.status), ['correct', 'correct', 'correct']);
  assert.equal(j.results[0].repeats, 1);
});

test('isti\'adha before the first word is ignored', () => {
  const u = [12, 33, 13, 31, 14, 15, 31, 16, ...flat(W[0].forms[0], W[1].forms[0], W[2].forms[0])];
  const j = new Judge(W, V);
  j.update(u, u.length, true);
  assert.deepEqual(j.results.map((r) => r.status), ['correct', 'correct', 'correct']);
});

test('alternate forms are accepted', () => {
  const words = [{ forms: [[2, 31, 3], [2, 34, 3]], stoppableAfter: true }, W[1]];
  const u = [2, 34, 3, ...W[1].forms[0]];
  const j = new Judge(words, V);
  j.update(u, u.length, true);
  assert.deepEqual(j.results.map((r) => r.status), ['correct', 'correct']);
});

test('words never reached become missed', () => {
  const j = new Judge(W, V);
  const u = W[0].forms[0];
  j.update(u, u.length, true);
  j.finishMissing();
  assert.deepEqual(j.results.map((r) => r.status), ['correct', 'missed', 'missed']);
});

test('helpers', () => {
  assert.deepEqual(toUnits([0, 2, 1, 0, 3], 0, 1), [2, 3]);
  assert.deepEqual(mapWords([{ stoppableAfter: true }, { stoppableAfter: true }], 2), [[0], [1]]);
  assert.deepEqual(
    mapWords([{ stoppableAfter: false }, { stoppableAfter: false }, { stoppableAfter: true }, { stoppableAfter: true }], 2),
    [[0, 1, 2], [3]],
  );
  assert.equal(worst(['correct', 'wrong']), 'wrong');
});
