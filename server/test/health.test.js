import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { createApp } from '../app.js';

async function getHealth(healthPing) {
  const server = createApp({ clientDist: '/tmp/polycast-health-test-no-static', healthPing }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/health`);
    return { status: response.status, body: await response.json() };
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test('health check reports ready when the database answers', async () => {
  let pinged = 0;
  const result = await getHealth(async () => { pinged += 1; });
  assert.equal(pinged, 1);
  assert.deepEqual(result, { status: 200, body: { status: 'ok' } });
});

test('health check reports unavailable when the database cannot be reached', async () => {
  const result = await getHealth(async () => { throw new Error('connect ECONNREFUSED'); });
  assert.equal(result.status, 503);
  assert.deepEqual(result.body, { status: 'unavailable', error: 'connect ECONNREFUSED' });
});
