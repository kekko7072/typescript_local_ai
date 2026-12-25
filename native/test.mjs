// Runs the built addon through typescript_local_ai against a local
// OpenAI-compatible stub: JavaScript → napi → bridge → rust_local_ai → HTTP.
// Build both first: `npm run build` here and in the parent folder.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';

import addon, { createAddon } from '@typescript_local_ai/native';
import { LocalAi, nativeBackend } from '../dist/node.js';

const requests = [];
let hangUps = 0;
const server = createServer(async (req, res) => {
  if (req.method === 'GET') return res.end(JSON.stringify({ data: [{ id: 'stub' }] }));
  let body = '';
  for await (const chunk of req) body += chunk;
  body = JSON.parse(body);
  requests.push(body);
  const prompt = body.messages.at(-1).content;
  if (!body.stream) {
    return res.end(JSON.stringify({ choices: [{ message: { content: `echo ${prompt}` }, finish_reason: 'stop' }] }));
  }
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const send = (content) => res.write(`data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`);
  send('echo ');
  if (prompt === 'stall') return res.on('close', () => hangUps++);
  send(prompt);
  res.end('data: [DONE]\n\n');
});

let ai;
before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}/v1`;
  ai = LocalAi.create({ backend: nativeBackend({ addon: createAddon({ backend: 'openai_compatible', baseUrl }) }) });
});
after(() => {
  server.closeAllConnections();
  server.close();
});

test('the system backend loads and reports a real state', async () => {
  const { availability, reason } = await addon.availability();
  assert.ok(['available', 'downloadable', 'downloading', 'unavailable'].includes(availability));
  if (availability !== 'available') assert.ok(reason);
});

test('generates and streams with session settings', async () => {
  assert.equal((await ai.availability()).availability, 'available');
  const session = await ai.createSession({ systemPrompt: 'Be brief.', temperature: 0.5 });
  assert.equal((await session.generate('héllo')).text, 'echo héllo');
  assert.equal(requests.at(-1).messages[0].content, 'Be brief.');
  assert.equal(requests.at(-1).temperature, 0.5);

  const chunks = [];
  for await (const chunk of session.stream('again')) chunks.push(chunk);
  assert.deepEqual(chunks, ['echo ', 'again']);
  session.destroy();
});

test('aborting a stream stops the server request and frees the session', async () => {
  const session = await ai.createSession();
  const controller = new AbortController();
  await assert.rejects(
    async () => {
      for await (const _ of session.stream('stall', { signal: controller.signal })) controller.abort();
    },
    { name: 'LocalAiError', code: 'cancelled' },
  );
  assert.equal((await session.generate('next')).text, 'echo next');
  assert.equal(hangUps, 1);
  session.destroy();
});

test('errors keep their category', async () => {
  await assert.rejects(ai.createSession({ topK: 3 }), { name: 'LocalAiError', code: 'unsupported' });
  const remote = createAddon({ backend: 'openai_compatible', baseUrl: 'http://example.com/v1' });
  await assert.rejects(remote.createSession(), { code: 'invalid-input' });
});
