import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { searchFlights, setFailureMode } from '../src/externalFlights.js';

const CABINS = ['economy', 'premium_economy', 'business', 'first'];

describe('searchFlights (mock external service)', () => {
  beforeEach(() => {
    setFailureMode(false);
  });

  test('returns all 50 seeded flights for an empty query', async () => {
    const flights = await searchFlights({});
    assert.equal(flights.length, 50);
  });

  test('returns all 50 seeded flights when called with no argument', async () => {
    const flights = await searchFlights();
    assert.equal(flights.length, 50);
  });

  test('covers all four cabin classes in the seeded flights', async () => {
    const flights = await searchFlights({});
    const found = new Set(flights.map((f) => f.cabinClass));
    for (const cabin of CABINS) {
      assert.ok(found.has(cabin), `missing cabin class ${cabin}`);
    }
  });

  test('every flight has valid field types and formats', async () => {
    const flights = await searchFlights({});
    for (const f of flights) {
      assert.equal(typeof f.id, 'string');
      assert.ok(f.id.length > 0);
      for (const key of ['airline', 'from', 'to']) {
        assert.equal(typeof f[key], 'string');
        assert.ok(f[key].length > 0 && f[key].length <= 50, `${key} length`);
      }
      assert.match(f.departDate, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(f.returnDate === null || /^\d{4}-\d{2}-\d{2}$/.test(f.returnDate));
      assert.match(f.departTime, /^\d{2}:\d{2}$/);
      assert.match(f.arriveTime, /^\d{2}:\d{2}$/);
      assert.ok(Number.isInteger(f.durationMinutes) && f.durationMinutes > 0);
      assert.ok(CABINS.includes(f.cabinClass));
      assert.equal(typeof f.price, 'number');
      assert.ok(f.price > 0);
      assert.ok(Number.isInteger(f.seatsAvailable) && f.seatsAvailable >= 0);
    }
  });

  test('every flight id is unique', async () => {
    const flights = await searchFlights({});
    assert.equal(new Set(flights.map((f) => f.id)).size, flights.length);
  });

  test('filters by from and every result matches', async () => {
    const [first] = await searchFlights({});
    const result = await searchFlights({ from: first.from });
    assert.ok(result.length >= 1);
    for (const f of result) assert.equal(f.from, first.from);
  });

  test('filters by to and every result matches', async () => {
    const [first] = await searchFlights({});
    const result = await searchFlights({ to: first.to });
    assert.ok(result.length >= 1);
    for (const f of result) assert.equal(f.to, first.to);
  });

  test('ignores capital letters in from', async () => {
    const [first] = await searchFlights({});
    const lower = await searchFlights({ from: first.from.toLowerCase() });
    const upper = await searchFlights({ from: first.from.toUpperCase() });
    assert.ok(lower.length >= 1);
    assert.deepEqual(lower, upper);
  });

  test('ignores capital letters in to', async () => {
    const [first] = await searchFlights({});
    const lower = await searchFlights({ to: first.to.toLowerCase() });
    const upper = await searchFlights({ to: first.to.toUpperCase() });
    assert.ok(lower.length >= 1);
    assert.deepEqual(lower, upper);
  });

  test('filters by exact departDate', async () => {
    const [first] = await searchFlights({});
    const result = await searchFlights({ departDate: first.departDate });
    assert.ok(result.length >= 1);
    for (const f of result) assert.equal(f.departDate, first.departDate);
  });

  test('filters by exact returnDate', async () => {
    const all = await searchFlights({});
    const roundTrip = all.find((f) => f.returnDate !== null);
    assert.ok(roundTrip, 'expected at least one round-trip flight');
    const result = await searchFlights({ returnDate: roundTrip.returnDate });
    assert.ok(result.length >= 1);
    for (const f of result) assert.equal(f.returnDate, roundTrip.returnDate);
  });

  test('one-way flights with null returnDate do not match a returnDate filter', async () => {
    const all = await searchFlights({});
    const roundTrip = all.find((f) => f.returnDate !== null);
    assert.ok(roundTrip, 'expected at least one round-trip flight');
    const result = await searchFlights({ returnDate: roundTrip.returnDate });
    for (const f of result) assert.notEqual(f.returnDate, null);
  });

  test('travellers keeps only flights with enough seats', async () => {
    const all = await searchFlights({});
    const max = Math.max(...all.map((f) => f.seatsAvailable));
    const result = await searchFlights({ travellers: String(max) });
    assert.ok(result.length >= 1);
    for (const f of result) assert.ok(f.seatsAvailable >= max);
  });

  test('travellers one above the largest seat count returns an empty array', async () => {
    const all = await searchFlights({});
    const max = Math.max(...all.map((f) => f.seatsAvailable));
    const result = await searchFlights({ travellers: String(max + 1) });
    assert.deepEqual(result, []);
  });

  test('filters by exact cabinClass for each of the four classes', async () => {
    for (const cabin of CABINS) {
      const result = await searchFlights({ cabinClass: cabin });
      assert.ok(result.length >= 1, `no flight for ${cabin}`);
      for (const f of result) assert.equal(f.cabinClass, cabin);
    }
  });

  test('requires all given filters to match together', async () => {
    const [first] = await searchFlights({});
    const query = {
      from: first.from,
      to: first.to,
      departDate: first.departDate,
      cabinClass: first.cabinClass,
      travellers: String(Math.max(first.seatsAvailable, 1)),
    };
    const result = await searchFlights(query);
    for (const f of result) {
      assert.equal(f.from, first.from);
      assert.equal(f.to, first.to);
      assert.equal(f.departDate, first.departDate);
      assert.equal(f.cabinClass, first.cabinClass);
      assert.ok(f.seatsAvailable >= Number(query.travellers));
    }
  });

  test('returns an empty array when one filter matches and another does not', async () => {
    const [first] = await searchFlights({});
    const result = await searchFlights({ from: first.from, to: 'no-such-place-xyz' });
    assert.deepEqual(result, []);
  });

  test('returns an empty array when nothing matches', async () => {
    const result = await searchFlights({ from: 'no-such-place-xyz' });
    assert.deepEqual(result, []);
  });

  test('ignores empty-string filter values', async () => {
    const result = await searchFlights({
      from: '', to: '', departDate: '', returnDate: '', travellers: '', cabinClass: '',
    });
    assert.equal(result.length, 50);
  });

  test('ignores missing (undefined) filter values', async () => {
    const result = await searchFlights({ from: undefined, cabinClass: undefined });
    assert.equal(result.length, 50);
  });

  test('returns copies so changing a result does not change later results', async () => {
    const first = await searchFlights({});
    const originalPrice = first[0].price;
    const originalFrom = first[0].from;
    first[0].price = 999999;
    first[0].from = 'CHANGED';
    first.pop();
    const second = await searchFlights({});
    assert.equal(second.length, 50);
    assert.equal(second[0].price, originalPrice);
    assert.equal(second[0].from, originalFrom);
  });

  test('rejects with an Error when failure mode is on', async () => {
    setFailureMode(true);
    await assert.rejects(searchFlights({}), (err) => err instanceof Error);
  });

  test('works normally again after failure mode is turned off', async () => {
    setFailureMode(true);
    await assert.rejects(searchFlights({}));
    setFailureMode(false);
    const flights = await searchFlights({});
    assert.equal(flights.length, 50);
  });
});
