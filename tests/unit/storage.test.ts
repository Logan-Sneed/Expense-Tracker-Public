import test, { beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import type { Expense } from '../../types/expense';
import { addExpense, deleteExpense, getExpenses, initializeDemoExpenses, saveExpenses, STORAGE_KEY, StorageError, updateExpense, validateExpenses } from '../../lib/storage';

class MemoryStorage implements Storage {
  data = new Map<string, string>();
  failRead = false;
  failWrite = false;
  get length() { return this.data.size; }
  clear() { this.data.clear(); }
  getItem(key: string) { if (this.failRead) throw new Error('private diagnostic'); return this.data.get(key) ?? null; }
  key(index: number) { return [...this.data.keys()][index] ?? null; }
  removeItem(key: string) { this.data.delete(key); }
  setItem(key: string, value: string) { if (this.failWrite) throw new Error('private diagnostic'); this.data.set(key, value); }
}
const record = (id = 'a', amount = 12.3): Expense => ({ id, amount, date: '2026-11-01', category: 'Food', description: 'Fictional groceries' });
let memory: MemoryStorage;
let oldWindow: PropertyDescriptor | undefined;
beforeEach(() => {
  memory = new MemoryStorage();
  oldWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: memory } });
});
afterEach(() => {
  if (oldWindow) Object.defineProperty(globalThis, 'window', oldWindow);
  else Reflect.deleteProperty(globalThis, 'window');
});

test('UNIT-022 missing storage initializes as an empty tracker without writing', () => {
  assert.deepEqual(getExpenses(), []);
  assert.equal(memory.length, 0);
});
test('UNIT-023 create and refresh-style reload return persisted records', () => {
  assert.deepEqual(addExpense(record()), [record()]);
  assert.deepEqual(getExpenses(), [record()]);
  assert.equal(JSON.parse(memory.getItem(STORAGE_KEY)!).length, 1);
});
test('UNIT-024 edit preserves identity even if a replacement ID is supplied', () => {
  addExpense(record());
  const updated = updateExpense('a', { id: 'replacement', amount: 8.5, description: 'Updated groceries' });
  assert.equal(updated[0].id, 'a');
  assert.equal(updated[0].amount, 8.5);
  assert.equal(updated.length, 1);
  assert.equal(getExpenses()[0].description, 'Updated groceries');
});
test('UNIT-025 deletion removes only the chosen record', () => {
  addExpense(record('a')); addExpense(record('b'));
  assert.deepEqual(deleteExpense('a').map((e) => e.id), ['b']);
  assert.deepEqual(getExpenses().map((e) => e.id), ['b']);
});
test('UNIT-026 mutations read current storage rather than a stale caller list', () => {
  addExpense(record('a'));
  memory.setItem(STORAGE_KEY, JSON.stringify([record('a'), record('external')]));
  assert.deepEqual(addExpense(record('b')).map((e) => e.id), ['a', 'external', 'b']);
});
test('UNIT-027 duplicate IDs and missing edit/delete records produce typed conflicts', () => {
  addExpense(record());
  for (const action of [() => addExpense(record()), () => updateExpense('missing', { amount: 1 }), () => deleteExpense('missing')]) {
    assert.throws(action, (error: unknown) => error instanceof StorageError && error.code === 'conflict');
  }
  assert.deepEqual(getExpenses(), [record()]);
});
test('UNIT-028 malformed JSON is preserved and cannot be silently replaced by demo/add', () => {
  memory.setItem(STORAGE_KEY, '{broken');
  for (const action of [getExpenses, () => addExpense(record()), () => initializeDemoExpenses([record()])]) {
    assert.throws(action, (error: unknown) => error instanceof StorageError && error.code === 'malformed');
    assert.equal(memory.getItem(STORAGE_KEY), '{broken');
  }
});
test('UNIT-029 stored schema, duplicate identifiers and invalid values are refused', () => {
  for (const data of [null, {}, [record(), record()], [{ ...record(), category: 'Unknown' }], [{ ...record(), amount: -1 }], [{ ...record(), date: '2026-02-30' }], [{ ...record(), description: '' }], [{ ...record(), id: '' }]]) {
    memory.setItem(STORAGE_KEY, JSON.stringify(data));
    assert.throws(getExpenses, (error: unknown) => error instanceof StorageError && error.code === 'malformed');
  }
});
test('UNIT-030 storage read failures show generic errors without exposing diagnostics', () => {
  memory.failRead = true;
  assert.throws(getExpenses, (error: unknown) => error instanceof StorageError && error.code === 'unavailable' && !error.message.includes('private diagnostic'));
});
test('UNIT-031 failed writes preserve prior durable data and never return false success', () => {
  addExpense(record());
  const before = memory.getItem(STORAGE_KEY);
  memory.failWrite = true;
  assert.throws(() => updateExpense('a', { amount: 7 }), (error: unknown) => error instanceof StorageError && error.code === 'unavailable' && !error.message.includes('private diagnostic'));
  assert.equal(memory.getItem(STORAGE_KEY), before);
});
test('UNIT-032 invalid save values leave prior durable data unchanged', () => {
  addExpense(record());
  assert.throws(() => saveExpenses([{ ...record(), amount: NaN }]), (error: unknown) => error instanceof StorageError && error.code === 'validation');
  assert.deepEqual(getExpenses(), [record()]);
});
test('UNIT-033 demo initialization refuses nonempty user data and succeeds only when empty', () => {
  const demo = [record('demo')];
  assert.deepEqual(initializeDemoExpenses(demo), demo);
  assert.throws(() => initializeDemoExpenses([record('replacement')]), (error: unknown) => error instanceof StorageError && error.code === 'conflict');
  assert.deepEqual(getExpenses(), demo);
});
test('UNIT-034 denied localStorage getter is translated to a safe typed error', () => {
  Object.defineProperty(globalThis, 'window', { configurable: true, value: Object.defineProperty({}, 'localStorage', { get() { throw new Error('private diagnostic'); } }) });
  assert.throws(getExpenses, (error: unknown) => error instanceof StorageError && error.code === 'unavailable' && !error.message.includes('private diagnostic'));
});
test('UNIT-035 record copies omit unrecognized properties and do not mutate caller records', () => {
  const input = { ...record(), internal: 'not stored' };
  const result = validateExpenses([input]);
  assert.deepEqual(result, [record()]);
  result[0].description = 'Changed copy';
  assert.equal(input.description, 'Fictional groceries');
});
