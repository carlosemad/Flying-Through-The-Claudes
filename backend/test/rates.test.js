import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { getRates } from '../src/exchangeRates.js';

const CURRENCIES = ['EUR', 'USD', 'GBP', 'JPY', 'AED', 'CHF', 'CAD', 'AUD', 'EGP'];

test('GET /api/rates returns the euro as base with a rate for each currency', async () => {
  const response = await request(app).get('/api/rates');

  assert.equal(response.status, 200);
  assert.equal(response.body.base, 'EUR');
  assert.deepEqual(Object.keys(response.body.rates).sort(), [...CURRENCIES].sort());
});

test('the euro rate is exactly 1 and every rate is a positive number', async () => {
  const response = await request(app).get('/api/rates');

  assert.equal(response.body.rates.EUR, 1);
  for (const currency of CURRENCIES) {
    const rate = response.body.rates[currency];
    assert.ok(typeof rate === 'number' && rate > 0, `${currency} rate is not a positive number`);
  }
});

test('an unknown path under /api/rates returns a JSON 404', async () => {
  const response = await request(app).get('/api/rates/XYZ');

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: 'Route not found' });
});

test('getRates returns copies, so changing a result does not change later results', async () => {
  const first = await getRates();
  first.rates.USD = 999;
  first.base = 'CHANGED';

  const second = await getRates();
  assert.notEqual(second.rates.USD, 999);
  assert.equal(second.base, 'EUR');
});
