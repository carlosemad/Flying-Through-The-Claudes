import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';
import { searchFlights, setFailureMode } from '../src/externalFlights.js';

// Builds a valid query from a real seeded flight, then applies overrides.
// A value of undefined removes that parameter from the query.
async function validQuery(overrides = {}) {
  const [flight] = await searchFlights({});
  const query = {
    from: flight.from,
    to: flight.to,
    departDate: flight.departDate,
    travellers: '1',
    ...overrides,
  };
  for (const key of Object.keys(query)) {
    if (query[key] === undefined) delete query[key];
  }
  return query;
}

function assertErrorShape(res) {
  assert.match(res.headers['content-type'], /application\/json/);
  assert.deepEqual(Object.keys(res.body), ['error']);
  assert.equal(typeof res.body.error, 'string');
  assert.ok(res.body.error.length > 0);
}

async function expect400(overrides) {
  const res = await request(app).get('/api/flights').query(await validQuery(overrides));
  assert.equal(res.status, 400);
  assertErrorShape(res);
}

async function expect200(overrides) {
  const res = await request(app).get('/api/flights').query(await validQuery(overrides));
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body));
  return res;
}

describe('GET /api/flights', () => {
  beforeEach(() => {
    setFailureMode(false);
  });

  describe('valid searches', () => {
    test('returns 200 and a JSON array of flights matching the search', async () => {
      const [flight] = await searchFlights({});
      const res = await expect200({});
      assert.match(res.headers['content-type'], /application\/json/);
      assert.ok(res.body.length >= 1);
      for (const f of res.body) {
        assert.equal(f.from, flight.from);
        assert.equal(f.to, flight.to);
        assert.equal(f.departDate, flight.departDate);
        assert.ok(f.seatsAvailable >= 1);
      }
    });

    test('returns 200 and an empty array when no flight matches', async () => {
      const res = await expect200({ from: 'no-such-place-xyz' });
      assert.deepEqual(res.body, []);
    });

    test('applies the cabinClass filter', async () => {
      const [flight] = await searchFlights({});
      const res = await expect200({ cabinClass: flight.cabinClass });
      assert.ok(res.body.length >= 1);
      for (const f of res.body) assert.equal(f.cabinClass, flight.cabinClass);
    });

    test('applies the travellers filter using seatsAvailable', async () => {
      const res = await expect200({ travellers: '9' });
      for (const f of res.body) assert.ok(f.seatsAvailable >= 9);
    });

    test('accepts travellers 1 (lower boundary)', async () => {
      await expect200({ travellers: '1' });
    });

    test('accepts travellers 9 (upper boundary)', async () => {
      await expect200({ travellers: '9' });
    });

    test('accepts from and to with exactly 50 characters', async () => {
      await expect200({ from: 'a'.repeat(50) });
      await expect200({ to: 'a'.repeat(50) });
    });

    test('accepts a blank returnDate as a one-way search', async () => {
      await expect200({ returnDate: '' });
    });

    test('accepts a blank cabinClass as all classes', async () => {
      const [flight] = await searchFlights({});
      const res = await expect200({ from: flight.from, cabinClass: '' });
      assert.ok(res.body.length >= 1);
    });

    test('accepts both optional params blank together', async () => {
      await expect200({ returnDate: '', cabinClass: '' });
    });

    test('accepts each of the four allowed cabinClass values', async () => {
      for (const cabinClass of ['economy', 'premium_economy', 'business', 'first']) {
        await expect200({ cabinClass });
      }
    });

    test('accepts a returnDate after departDate', async () => {
      await expect200({ departDate: '2027-06-15', returnDate: '2027-06-16' });
    });

    test('accepts a returnDate equal to departDate', async () => {
      await expect200({ departDate: '2027-06-15', returnDate: '2027-06-15' });
    });
  });

  describe('required params: from, to, departDate, travellers', () => {
    for (const name of ['from', 'to', 'departDate', 'travellers']) {
      test(`returns 400 when ${name} is missing`, async () => {
        await expect400({ [name]: undefined });
      });

      test(`returns 400 when ${name} is blank`, async () => {
        await expect400({ [name]: '' });
      });

      test(`returns 400 when ${name} is only spaces`, async () => {
        await expect400({ [name]: '   ' });
      });
    }

    test('returns 400 when there are no query params at all', async () => {
      const res = await request(app).get('/api/flights');
      assert.equal(res.status, 400);
      assertErrorShape(res);
    });
  });

  describe('from and to length limit', () => {
    test('returns 400 when from has 51 characters', async () => {
      await expect400({ from: 'a'.repeat(51) });
    });

    test('returns 400 when to has 51 characters', async () => {
      await expect400({ to: 'a'.repeat(51) });
    });
  });

  describe('departDate format', () => {
    for (const bad of ['15-06-2027', '2027/06/15', '2027-6-15', '2027-06-5', 'tomorrow']) {
      test(`returns 400 for departDate "${bad}"`, async () => {
        await expect400({ departDate: bad });
      });
    }

    for (const bad of ['2027-02-30', '2027-13-01', '2027-00-10']) {
      test(`returns 400 for impossible departDate "${bad}"`, async () => {
        await expect400({ departDate: bad });
      });
    }
  });

  describe('travellers', () => {
    for (const bad of ['0', '10', '-1', '2.5', 'abc', '']) {
      test(`returns 400 for travellers "${bad}"`, async () => {
        await expect400({ travellers: bad });
      });
    }
  });

  describe('returnDate', () => {
    test('returns 400 when returnDate is before departDate', async () => {
      await expect400({ departDate: '2027-06-15', returnDate: '2027-06-14' });
    });

    for (const bad of ['16-06-2027', '2027/06/16', '2027-6-16', 'next-week']) {
      test(`returns 400 for returnDate format "${bad}"`, async () => {
        await expect400({ returnDate: bad });
      });
    }

    test('returns 400 for an impossible returnDate 2027-02-30', async () => {
      await expect400({ returnDate: '2027-02-30' });
    });
  });

  describe('cabinClass', () => {
    test('returns 400 for an unknown cabinClass', async () => {
      await expect400({ cabinClass: 'luxury' });
    });

    test('returns 400 for a wrong-case cabinClass "Economy"', async () => {
      await expect400({ cabinClass: 'Economy' });
    });
  });

  describe('repeated parameters', () => {
    test('returns 400 when from is repeated (?from=a&from=b)', async () => {
      const q = await validQuery({ from: undefined });
      const extra = new URLSearchParams(q).toString();
      const res = await request(app).get(`/api/flights?from=a&from=b&${extra}`);
      assert.equal(res.status, 400);
      assertErrorShape(res);
    });
  });

  describe('unknown routes', () => {
    test('returns 404 with "Route not found" for /api/flights/123', async () => {
      const res = await request(app).get('/api/flights/123');
      assert.equal(res.status, 404);
      assert.match(res.headers['content-type'], /application\/json/);
      assert.deepEqual(res.body, { error: 'Route not found' });
    });

    test('returns 404 with "Route not found" for /api/nope', async () => {
      const res = await request(app).get('/api/nope');
      assert.equal(res.status, 404);
      assert.match(res.headers['content-type'], /application\/json/);
      assert.deepEqual(res.body, { error: 'Route not found' });
    });
  });

  describe('external service failure', () => {
    // BUG FOUND: when the external service fails, the API answers 500 instead of 502.
    // The spec and backend/CLAUDE.md say it must be 502 with { "error": "..." }.
    // This test is left failing on purpose.
    test('BUG: returns 502 with an error body when the external service fails on a valid search', async () => {
      const query = await validQuery();
      setFailureMode(true);
      const res = await request(app).get('/api/flights').query(query);
      assert.equal(res.status, 502);
      assertErrorShape(res);
    });

    test('returns 200 again after failure mode is turned off', async () => {
      const query = await validQuery();
      setFailureMode(true);
      await request(app).get('/api/flights').query(query);
      setFailureMode(false);
      const res = await request(app).get('/api/flights').query(query);
      assert.equal(res.status, 200);
    });
  });
});
