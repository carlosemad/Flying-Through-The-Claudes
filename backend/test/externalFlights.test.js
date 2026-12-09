import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { searchFlights, setFailureMode } from '../src/externalFlights.js';

// Every test starts with the service working, even if a previous test broke it.
beforeEach(() => {
  setFailureMode(false);
});

test('searchFlights returns the 50 sample flights', async () => {
  const flights = await searchFlights({});

  assert.equal(flights.length, 50);
});

// For the filter tests: the ids of a list of flights, to compare lists easily.
const ids = (flights) => flights.map((flight) => flight.id);

test('every flight has all the required fields', async () => {
  const flights = await searchFlights({});
  const requiredFields = [
    'id', 'airline', 'from', 'to', 'departDate', 'returnDate', 'departTime',
    'arriveTime', 'durationMinutes', 'cabinClass', 'price', 'seatsAvailable',
  ];

  for (const flight of flights) {
    for (const field of requiredFields) {
      assert.ok(field in flight, `flight ${flight.id} is missing ${field}`);
    }
  }
});

test('the sample flights cover all four cabin classes', async () => {
  const flights = await searchFlights({});
  const cabins = new Set(flights.map((flight) => flight.cabinClass));

  assert.deepEqual([...cabins].sort(), ['business', 'economy', 'first', 'premium_economy']);
});

test('changing a returned flight does not change the next result', async () => {
  const first = await searchFlights({});
  first[0].price = 1;

  const second = await searchFlights({});
  assert.notEqual(second[0].price, 1);
});

test('searchFlights rejects when the service is set to fail', async () => {
  setFailureMode(true);

  await assert.rejects(() => searchFlights({}), {
    message: 'External flight service is unavailable',
  });
});

test('filters by from (ignores capital letters)', async () => {
  const all = await searchFlights({});
  const flights = await searchFlights({ from: 'london' });
  const expected = all.filter((flight) => flight.from === 'London');

  assert.ok(expected.length > 1 && expected.length < all.length);
  assert.deepEqual(ids(flights), ids(expected));
});

test('filters by to', async () => {
  const all = await searchFlights({});
  const flights = await searchFlights({ to: 'Chicago' });
  const expected = all.filter((flight) => flight.to === 'Chicago');

  assert.ok(expected.length > 1 && expected.length < all.length);
  assert.deepEqual(ids(flights), ids(expected));
});

test('filters by departDate', async () => {
  const all = await searchFlights({});
  const flights = await searchFlights({ departDate: '2027-02-03' });
  const expected = all.filter((flight) => flight.departDate === '2027-02-03');

  assert.ok(expected.length > 1 && expected.length < all.length);
  assert.deepEqual(ids(flights), ids(expected));
});

test('filters by returnDate', async () => {
  const flights = await searchFlights({ returnDate: '2027-01-20' });

  assert.equal(flights.length, 1);
});

test('travellers keeps only flights with enough seats', async () => {
  const all = await searchFlights({});
  const flights = await searchFlights({ travellers: '5' });
  const expected = all.filter((flight) => flight.seatsAvailable >= 5);

  // Some flights have fewer than 5 seats (or none), so some must be left out.
  assert.ok(expected.length > 0 && expected.length < all.length);
  assert.deepEqual(ids(flights), ids(expected));
});

test('a sold-out flight (0 seats) never matches a travellers filter', async () => {
  const all = await searchFlights({});
  const flights = await searchFlights({ travellers: '1' });

  assert.ok(all.some((flight) => flight.seatsAvailable === 0));
  assert.ok(flights.every((flight) => flight.seatsAvailable >= 1));
});

test('filters by cabinClass', async () => {
  const all = await searchFlights({});
  const flights = await searchFlights({ cabinClass: 'business' });
  const expected = all.filter((flight) => flight.cabinClass === 'business');

  assert.ok(expected.length > 1 && expected.length < all.length);
  assert.deepEqual(ids(flights), ids(expected));
});

test('combines filters: all of them must match', async () => {
  const flights = await searchFlights({ from: 'New York', cabinClass: 'first' });

  assert.equal(flights.length, 1);
});

test('returns an empty array when nothing matches', async () => {
  const flights = await searchFlights({ to: 'Tokyo', cabinClass: 'business' });

  assert.deepEqual(flights, []);
});

test('an empty search value is ignored', async () => {
  const flights = await searchFlights({ from: '' });

  assert.equal(flights.length, 50);
});
