import assert from 'node:assert/strict';
import test from 'node:test';
import { shutdownServer } from './shutdown.js';

function fakes() {
  const events = [];
  let redisOpen = true;
  const errors = [];
  return {
    events,
    errors,
    logger: { error: (meta, msg) => errors.push(msg) },
    transcriptWorker: { stop: async () => { events.push('transcript-worker stopped'); } },
    redisClient: {
      async del(key) {
        if (!redisOpen) throw new Error('The client is closed');
        events.push(`redis del ${key}`);
      },
      async quit() { redisOpen = false; events.push('redis quit'); },
    },
    pool: { end: async () => { events.push('pool ended'); } },
  };
}

test('sockets close and their Redis cleanup finishes before Redis quits', async () => {
  const f = fakes();
  await shutdownServer({
    ...f,
    // Closing sockets fires presence cleanup that still writes to Redis.
    closeSockets: async () => {
      f.events.push('sockets closing');
      await new Promise((resolve) => setTimeout(resolve, 5));
      await f.redisClient.del('online:user-1');
      f.events.push('sockets closed');
    },
  });
  assert.deepEqual(f.events, [
    'transcript-worker stopped',
    'sockets closing',
    'redis del online:user-1',
    'sockets closed',
    'redis quit',
    'pool ended',
  ]);
  assert.deepEqual(f.errors, []);
});

test('a failing step is logged and the remaining steps still run', async () => {
  const f = fakes();
  await shutdownServer({
    ...f,
    closeSockets: async () => { throw new Error('socket close failed'); },
  });
  assert.deepEqual(f.events, ['transcript-worker stopped', 'redis quit', 'pool ended']);
  assert.deepEqual(f.errors, ['Socket and HTTP server shutdown failed']);
});
