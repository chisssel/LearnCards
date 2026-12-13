import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const scope = 'http://localhost:4173/';
const worker = (await readFile(new URL('../sw.js', import.meta.url), 'utf8'))
  .replace('__BUILD_VERSION__', 'new')
  .replace("'__BUILD_ASSETS__'", '["index.html"]');

function createWorker({ addAll, names = [], pages = [] } = {}) {
  const handlers = {};
  const events = [];
  const caches = {
    open: async () => ({ addAll }),
    keys: async () => names,
    delete: async name => events.push('delete ' + name),
  };
  const self = {
    registration: { scope },
    addEventListener: (type, handler) => { handlers[type] = handler; },
    skipWaiting: async () => events.push('skipWaiting'),
    clients: {
      claim: async () => events.push('claim'),
      matchAll: async () => pages.map(url => ({
        url,
        navigate: async target => events.push('navigate ' + target),
      })),
    },
  };
  runInNewContext(worker, { self, caches, URL, Request });
  function dispatch(type) {
    let task;
    handlers[type]({ waitUntil(promise) { task = promise; } });
    return task;
  }
  return { dispatch, events };
}

test('a failed download leaves the existing worker in control', async () => {
  const { dispatch, events } = createWorker({
    addAll: async () => { throw new Error('incomplete download'); },
  });
  await assert.rejects(dispatch('install'), /incomplete download/);
  assert.deepEqual(events, []);
});

test('a successful update refreshes only LearnCards tabs and preserves their URLs', async () => {
  const index = scope + 'index.html?topic=linux#card';
  const { dispatch, events } = createWorker({
    addAll: async () => { events.push('cached'); },
    names: ['learncards-old', 'learncards-new', 'unrelated'],
    pages: [scope, index, scope + 'other.html'],
  });
  await dispatch('install');
  await dispatch('activate');
  assert.deepEqual(events, [
    'cached', 'skipWaiting', 'delete learncards-old', 'claim',
    'navigate ' + scope, 'navigate ' + index,
  ]);
});

test('a first installation does not reload the open card', async () => {
  const { dispatch, events } = createWorker({ names: ['learncards-new'], pages: [scope] });
  await dispatch('activate');
  assert.deepEqual(events, ['claim']);
});
