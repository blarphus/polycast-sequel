import assert from 'node:assert/strict';
import test from 'node:test';
import { createCleanupTracker } from '../socket/cleanupTracker.js';

test('drain waits for every tracked disconnect cleanup, including ones added while draining', async () => {
  const tracker = createCleanupTracker({ error() {} });
  const done = [];
  tracker.track('presence', new Promise((resolve) => setTimeout(() => { done.push('presence'); resolve(); }, 10)));
  tracker.track('call', (async () => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    tracker.track('group-call', new Promise((resolve) => setTimeout(() => { done.push('group-call'); resolve(); }, 15)));
    done.push('call');
  })());
  await tracker.drain();
  assert.deepEqual(done.sort(), ['call', 'group-call', 'presence']);
  assert.equal(tracker.size, 0);
});

test('a failed cleanup is logged with its label and does not stop the drain', async () => {
  const logged = [];
  const tracker = createCleanupTracker({ error: (meta, msg) => logged.push([meta.cleanup, meta.err.message, msg]) });
  let finished = false;
  tracker.track('presence', Promise.reject(new Error('The client is closed')));
  tracker.track('call', new Promise((resolve) => setTimeout(() => { finished = true; resolve(); }, 5)));
  await tracker.drain();
  assert.equal(finished, true);
  assert.deepEqual(logged, [['presence', 'The client is closed', 'Socket disconnect cleanup failed']]);
});
