import { test } from 'node:test';
import assert from 'node:assert';
import { ExpenseClient } from '../../client/dist/index.js';

test('frontend can create client', () => {
  const client = new ExpenseClient({ baseUrl: 'http://localhost:8000' });
  assert.ok(client);
});
