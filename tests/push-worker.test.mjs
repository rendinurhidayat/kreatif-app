import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
async function click(target) {
  const handlers = {};
  const commands = [];
  const self = { location: { origin: 'https://studio.example' },
    addEventListener: (name, fn) => { handlers[name] = fn; },
    clients: { matchAll: async () => [], openWindow: async url => commands.push(url) } };
  vm.runInNewContext(source, { self, URL });
  let task;
  handlers.notificationclick({ notification: { close() {}, data: { url: target } }, waitUntil(work) { task = work; } });
  await task;
  return commands[0];
}
test('notification opens only same-origin routes', async () => {
  assert.equal(await click('/proyek/qa'), 'https://studio.example/proyek/qa');
  assert.equal(await click('https://evil.example/fake'), 'https://studio.example/');
  assert.equal(await click('//evil.example'), 'https://studio.example/');
  assert.equal(await click('http://['), 'https://studio.example/');
});
