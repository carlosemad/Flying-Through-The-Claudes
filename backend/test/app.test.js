import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../src/app.js';

test('the removed GET /api/health route now returns a JSON 404', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: 'Route not found' });
});

test('unknown /api route returns a JSON 404', async () => {
  const response = await request(app).get('/api/nope');

  assert.equal(response.status, 404);
  assert.deepEqual(response.body, { error: 'Route not found' });
});

test('broken JSON returns a JSON 400', async () => {
  const response = await request(app)
    .post('/api/flights')
    .set('Content-Type', 'application/json')
    .send('{ broken');

  assert.equal(response.status, 400);
  assert.equal(typeof response.body.error, 'string');
});
