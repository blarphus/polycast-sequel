import assert from 'node:assert/strict';
import test from 'node:test';
import { pickBestImage } from './imagePick.js';

async function withMockedFetch(geminiReply, run) {
  const previousKey = process.env.GEMINI_API_KEY;
  const previousFetch = globalThis.fetch;
  process.env.GEMINI_API_KEY = 'test-key';
  const geminiRequests = [];
  globalThis.fetch = async (url, options) => {
    if (String(url).includes('generativelanguage.googleapis.com')) {
      geminiRequests.push(JSON.parse(options.body));
      return new Response(JSON.stringify(geminiReply), { status: 200 });
    }
    return new Response(new Uint8Array([0xff, 0xd8, 0xff]), { status: 200, headers: { 'Content-Type': 'image/jpeg' } });
  };
  try {
    await run(geminiRequests);
  } finally {
    globalThis.fetch = previousFetch;
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  }
}

const candidates = ['https://img.test/a.jpg', 'https://img.test/b.jpg'];

test('image selection asks for enough output budget to finish its JSON after thinking', async () => {
  await withMockedFetch({
    candidates: [{ finishReason: 'STOP', content: { parts: [{ text: '{"index":1,"scene_description":"A letter on a desk"}' }] } }],
  }, async (requests) => {
    const picked = await pickBestImage({ word: 'sobre', definition: 'about', sentence: '', candidates });
    assert.equal(picked.url, candidates[1]);
    assert.equal(picked.sceneDescription, 'A letter on a desk');
    assert.equal(picked.fallbackNotice, undefined);
    assert.ok(requests[0].generationConfig.maxOutputTokens >= 1024);
  });
});

test('a cut-off image selection is reported as such in the visible fallback notice', async () => {
  await withMockedFetch({
    candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"index' }] } }],
  }, async () => {
    const picked = await pickBestImage({ word: 'sobre', definition: 'about', sentence: '', candidates });
    assert.equal(picked.url, candidates[0]);
    assert.match(picked.fallbackNotice.message, /cut off at maxOutputTokens/);
  });
});
