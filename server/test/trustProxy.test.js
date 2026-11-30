import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { createApp } from '../app.js';

// The test client connects from 127.0.0.1, standing in for Render's load
// balancer. In production X-Forwarded-For arrives as "<client>, <Cloudflare
// edge>", and the edge address differs from request to request.
test('rate limits are per client behind the proxy and ignore forged forwarding entries', async () => {
  const server = createApp({ clientDist: '/tmp/polycast-trust-proxy-test-no-static' }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const { port } = server.address();
    const signup = async (forwardedFor) => {
      const response = await fetch(`http://127.0.0.1:${port}/api/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': forwardedFor },
        body: JSON.stringify({ username: '', password: '' }),
      });
      await response.arrayBuffer();
      return Number(response.headers.get('ratelimit-remaining'));
    };

    const first = await signup('203.0.113.10, 172.64.0.1');
    assert.ok(Number.isInteger(first), 'signup responses carry the rate-limit header');
    // Same client through a different Cloudflare edge: same limit.
    assert.equal(await signup('203.0.113.10, 172.64.0.2'), first - 1);

    // A different client gets its own limit instead of sharing one.
    assert.equal(await signup('198.51.100.20, 172.64.0.1'), first);

    // A forged leading entry does not give the first client a fresh limit.
    assert.equal(await signup('192.0.2.99, 203.0.113.10, 172.64.0.3'), first - 2);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
