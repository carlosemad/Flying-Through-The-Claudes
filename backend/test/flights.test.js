import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { setFailureMode } from '../src/externalFlights.js';

// A search that passes validation. Each test below changes one thing.
const VALID = { from: 'London', to: 'Paris', departDate: '2027-01-15', travellers: '2' };

beforeEach(() => {
  setFailureMode(false);
});

test('GET /api/flights returns the flights for a valid search', async () => {
  const response = await request(app).get('/api/flights').query(VALID);

  assert.equal(response.status, 200);
  assert.ok(Array.isArray(response.body));
  assert.equal(response.body.length, 2);
});

test('GET /api/flights applies the search filters from the URL', async () => {
  const response = await request(app)
    .get('/api/flights')
    .query({ ...VALID, cabinClass: 'economy' });

  assert.equal(response.status, 200);
  assert.equal(response.body.length, 1);
  assert.equal(response.body[0].cabinClass, 'economy');
});

test('GET /api/flights returns [] when no flight matches', async () => {
  const response = await request(app).get('/api/flights').query({ ...VALID, to: 'Tokyo' });

  assert.equal(response.status, 200);
  assert.deepEqual(response.body, []);
});

test('optional inputs may be blank or valid', async () => {
  const blank = await request(app).get('/api/flights').query({ ...VALID, returnDate: '', cabinClass: '' });
  assert.equal(blank.status, 200);

  const valid = await request(app).get('/api/flights').query({ ...VALID, returnDate: '2027-01-20' });
  assert.equal(valid.status, 200);
  assert.equal(valid.body.length, 1);
});

// Returns VALID without one field, to test the "required" rule.
function without(name) {
  return Object.fromEntries(Object.entries(VALID).filter(([key]) => key !== name));
}

const INVALID_SEARCHES = [
  ['missing from', without('from'), 'from is required'],
  ['missing to', without('to'), 'to is required'],
  ['missing departDate', without('departDate'), 'departDate is required'],
  ['missing travellers', without('travellers'), 'travellers is required'],
  ['blank from', { ...VALID, from: '   ' }, 'from is required'],
  ['from over 50 characters', { ...VALID, from: 'a'.repeat(51) }, 'from must be at most 50 characters'],
  ['to over 50 characters', { ...VALID, to: 'a'.repeat(51) }, 'to must be at most 50 characters'],
  ['departDate in the wrong format', { ...VALID, departDate: '15-01-2027' }, 'departDate must be a real date in YYYY-MM-DD format'],
  ['departDate that does not exist', { ...VALID, departDate: '2027-02-30' }, 'departDate must be a real date in YYYY-MM-DD format'],
  ['travellers is 0', { ...VALID, travellers: '0' }, 'travellers must be a whole number from 1 to 9'],
  ['travellers is 10', { ...VALID, travellers: '10' }, 'travellers must be a whole number from 1 to 9'],
  ['travellers is not whole', { ...VALID, travellers: '2.5' }, 'travellers must be a whole number from 1 to 9'],
  ['travellers is text', { ...VALID, travellers: 'abc' }, 'travellers must be a whole number from 1 to 9'],
  ['returnDate in the wrong format', { ...VALID, returnDate: '20/01/2027' }, 'returnDate must be a real date in YYYY-MM-DD format'],
  ['returnDate before departDate', { ...VALID, returnDate: '2027-01-10' }, 'returnDate must not be before departDate'],
  ['unknown cabinClass', { ...VALID, cabinClass: 'luxury' }, 'cabinClass must be one of: economy, premium_economy, business, first'],
];

for (const [name, query, message] of INVALID_SEARCHES) {
  test(`GET /api/flights returns 400 for ${name}`, async () => {
    const response = await request(app).get('/api/flights').query(query);

    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: message });
  });
}

test('GET /api/flights returns 502 when the external service fails', async () => {
  setFailureMode(true);

  const response = await request(app).get('/api/flights').query(VALID);

  assert.equal(response.status, 502);
  assert.equal(typeof response.body.error, 'string');
  assert.ok(response.body.error.length > 0);
});

test('an invalid search returns 400 even when the external service is down', async () => {
  setFailureMode(true);

  const response = await request(app).get('/api/flights').query({ ...VALID, travellers: '0' });

  assert.equal(response.status, 400);
});

test('GET /api/flights returns 400 when a parameter is repeated', async () => {
  const response = await request(app).get('/api/flights?from=London&from=Paris&to=Paris&departDate=2027-01-15&travellers=2');

  assert.equal(response.status, 400);
  assert.deepEqual(response.body, { error: 'from must be a single value' });
});
