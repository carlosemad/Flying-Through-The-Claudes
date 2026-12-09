import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/store.js';

// Made-up data, used only by these tests.
const seed = [
  { id: '1', name: 'First', done: false },
  { id: '2', name: 'Second', done: false },
];

const store = createStore(seed);

// Every test starts from the same data.
beforeEach(() => {
  store.reset();
});

test('create assigns an id and saves the item', () => {
  const created = store.create({ name: 'Third', done: false });

  assert.equal(typeof created.id, 'string');
  assert.notEqual(created.id, '');
  assert.deepEqual(store.getById(created.id), created);
});

test('getById returns undefined for an unknown id', () => {
  assert.equal(store.getById('nope'), undefined);
});

test('update changes only the given fields', () => {
  store.update('1', { done: true });

  assert.deepEqual(store.getById('1'), { id: '1', name: 'First', done: true });
  assert.deepEqual(store.getById('2'), seed[1]);
});

test('remove deletes the item', () => {
  assert.equal(store.remove('1'), true);

  assert.equal(store.getById('1'), undefined);
  assert.deepEqual(store.getAll(), [seed[1]]);
});

test('reset restores the seed data', () => {
  store.create({ name: 'Third', done: false });
  store.update('1', { name: 'Changed' });
  store.remove('2');

  store.reset();

  assert.deepEqual(store.getAll(), seed);
});
