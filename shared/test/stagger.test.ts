import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STAGGER, createStagger, hitStagger, needed, stunned, tickStagger } from '../src/stagger.ts';

const BODY = { head: false, back: false };
const HEAD = { head: true, back: false };

test('la jauge pleine ne suffit pas : il faut un coup à la tête', () => {
  const s = createStagger();
  for (let i = 0; i < 50; i++) assert.equal(hitStagger(s, 40, BODY), false);
  assert.ok(s.buildup >= needed(s), 'la jauge est pleine');
  assert.equal(stunned(s), false);
  assert.equal(hitStagger(s, 40, HEAD), true, 'le coup à la tête déclenche');
  assert.equal(stunned(s), true);
});

test('un coup à la tête avant la jauge pleine ne fait rien', () => {
  const s = createStagger();
  assert.equal(hitStagger(s, 40, HEAD), false);
  assert.equal(s.buildup, 40);
});

test('un coup dans le dos compte plus dans la jauge', () => {
  const front = createStagger();
  const back = createStagger();
  hitStagger(front, 100, BODY);
  hitStagger(back, 100, { head: false, back: true });
  assert.equal(front.buildup, 100);
  assert.equal(back.buildup, 100 * STAGGER.backFactor);
});

test('le deuxième étourdissement demande plus de dégâts', () => {
  const s = createStagger();
  hitStagger(s, needed(s), HEAD);
  const second = needed(s);
  assert.ok(second > STAGGER.threshold, `seuil passé de ${STAGGER.threshold} à ${second}`);
  tickStagger(s, STAGGER.stunMs);
  hitStagger(s, second - 2, BODY);
  assert.equal(hitStagger(s, 1, HEAD), false, 'une unité sous le seuil : pas encore');
  assert.equal(hitStagger(s, 1, HEAD), true, 'seuil atteint : la tête déclenche');
  assert.equal(s.stuns, 2);
});

test('pendant l’étourdissement, rien ne s’accumule et rien ne se redéclenche', () => {
  const s = createStagger();
  hitStagger(s, needed(s), HEAD);
  assert.equal(hitStagger(s, 500, HEAD), false);
  assert.equal(s.buildup, 0);
  assert.equal(s.stuns, 1);
});

test('l’étourdissement finit après sa durée', () => {
  const s = createStagger();
  hitStagger(s, needed(s), HEAD);
  tickStagger(s, STAGGER.stunMs - 1);
  assert.equal(stunned(s), true);
  tickStagger(s, 1);
  assert.equal(stunned(s), false);
  assert.equal(s.left, 0);
});
