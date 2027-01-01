// スマホ内の保存（IndexedDB）と、スプレッドシートとの同期
import * as G from './google.js';
import { exchange } from './sheets.js';
import { DEFAULT_EXERCISES } from './core.js';

const BATCH = 30;
const records = new Map(); // "表:id" → 記録
const meta = {}; // 接続先、同期位置など
let db,
  syncing = null,
  again = false,
  timer;
const listeners = new Set();

const wait = (req) =>
  new Promise((ok, ng) => {
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ng(req.error);
  });
const done = (tx) =>
  new Promise((ok, ng) => {
    tx.oncomplete = () => ok();
    tx.onerror = tx.onabort = () => ng(tx.error);
  });
const keyOf = (r) => `${r.table}:${r.id}`;

export async function open() {
  const req = indexedDB.open('kintore-log', 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore('records', { keyPath: 'key' });
    req.result.createObjectStore('meta');
  };
  db = await wait(req);
  const tx = db.transaction(['records', 'meta']);
  const [rows, keys, vals] = await Promise.all([
    wait(tx.objectStore('records').getAll()),
    wait(tx.objectStore('meta').getAllKeys()),
    wait(tx.objectStore('meta').getAll()),
  ]);
  rows.forEach((r) => records.set(r.key, r));
  keys.forEach((k, i) => {
    meta[k] = vals[i];
  });
  const migrate = rows.filter((r) => !r.op);
  if (migrate.length) await put(migrate.map((r) => ({ ...r, dirty: true, op: crypto.randomUUID() })));
  if (meta.url || meta.token) await setMeta({ url: null, token: null, error: '' });
  if (!meta.seeded) {
    // updated_at を最小にして、以前の端末で直した種目を上書きしないようにする
    await put(
      DEFAULT_EXERCISES.map((e) => ({
        ...e,
        table: 'exercises',
        updated_at: 1,
        op: crypto.randomUUID(),
        deleted: false,
        dirty: true,
      })),
    );
    await setMeta({ seeded: true });
  }
  navigator.storage?.persist?.();
}

async function put(rows) {
  const tx = db.transaction('records', 'readwrite');
  const full = rows.map((r) => ({ ...r, key: keyOf(r) }));
  full.forEach((r) => tx.objectStore('records').put(r));
  await done(tx); // 端末への保存が確定してから画面へ反映する
  full.forEach((r) => records.set(r.key, r));
}

async function setMeta(values) {
  const tx = db.transaction('meta', 'readwrite');
  for (const [k, v] of Object.entries(values)) tx.objectStore('meta').put(v, k);
  await done(tx);
  Object.assign(meta, values);
}

export const all = (table) => [...records.values()].filter((r) => r.table === table && !r.deleted);
export const get = (table, id) => {
  const r = records.get(`${table}:${id}`);
  return r && !r.deleted ? r : undefined;
};
export const pending = () => [...records.values()].filter((r) => r.dirty).length;
export const onChange = (fn) => listeners.add(fn);
const notify = (kind) => listeners.forEach((fn) => fn(kind));

export async function save(table, ...rows) {
  return commit(rows.map((r) => ({ ...r, table })));
}

// 1操作に伴う設定・セット・日別記録を同じトランザクションで更新する。
export async function commit(rows) {
  const now = Date.now();
  await put(
    rows.map((r) => {
      const table = r.table;
      const id = r.id || crypto.randomUUID();
      const old = records.get(`${table}:${id}`);
      // 端末の時計が戻っていても、必ず直前の版より新しくする
      return {
        ...old,
        ...r,
        id,
        table,
        op: crypto.randomUUID(),
        deleted: false,
        ...(r.deleted ? { deleted: true } : {}),
        dirty: true,
        updated_at: Math.max(now, (old?.updated_at || 0) + 1),
      };
    }),
  );
  scheduleSync();
}
export const remove = (table, id) => save(table, { id, deleted: true });
export const restore = (table, id) => save(table, { id });

export const status = () => ({
  ai: false,
  connected: G.active(),
  linked: !!meta.sheet,
  syncing: !!syncing,
  pending: pending(),
  lastSync: meta.lastSync,
  error: meta.error || (meta.sheet && !G.active() ? 'Googleの再認証待ち' : ''),
});
export const prepare = () => G.prepare(!meta.sheet);
export function pause() {
  if (syncing) return;
  G.stop();
  notify('status');
}
export async function login(client, key) {
  if (syncing || G.active()) return;
  const first = !meta.sheet;
  client = meta.client || client.trim();
  const id = await G.authorize(client, meta.sheet, key.trim(), () => notify('status'));
  try {
    if (first) {
      await exchange(id, [], G.request, async (name) => {
        if (
          !confirm(
            '非公開の「' +
              name +
              '」（自分が所有）と、この端末の記録・設定を同期します。編集前・削除前の履歴もシートに残ります。続けますか？',
          )
        )
          throw Error('同期を中止しました。');
        const tx = db.transaction('meta', 'readwrite');
        tx.objectStore('meta').add(id, 'sheet');
        tx.objectStore('meta').put(client, 'client');
        await done(tx);
        Object.assign(meta, { sheet: id, client });
      });
    }
    await sync();
  } catch (e) {
    G.stop();
    throw e;
  }
}
export async function api() {
  throw Error('AI機能は現在未接続です。手入力で記録できます。');
}

export function scheduleSync() {
  notify('status');
  clearTimeout(timer);
  timer = setTimeout(sync, 1500);
}

export function sync() {
  if (!meta.sheet || !G.active()) return Promise.resolve();
  if (syncing) {
    again = true;
    return syncing;
  }
  const runLocked = () => (navigator.locks ? navigator.locks.request('kintore-log-sync', run) : run());
  syncing = runLocked()
    .catch(async (e) => {
      await setMeta({
        error:
          e instanceof TypeError || e instanceof DOMException
            ? '通信または保存に失敗しました。未送信の記録は端末に残ります。'
            : e.message,
      });
    })
    .finally(() => {
      syncing = null;
      notify('status');
      if (again) {
        again = false;
        scheduleSync();
      }
    });
  notify('status');
  return syncing;
}

async function run() {
  let more,
    conflicts = 0;
  do {
    const rows = await wait(db.transaction('records').objectStore('records').getAll());
    const batch = rows.filter((r) => r.dirty).slice(0, BATCH);
    if (batch.some((r) => !r.op)) throw Error('古い画面を閉じてアプリを再読み込みしてください。');
    const sent = new Set(batch.map((r) => r.op));
    const latest = await exchange(meta.sheet, batch, G.request);
    // 同期中に別タブで変更された行を守るため、同じトランザクションで再確認。
    const tx = db.transaction('records', 'readwrite'),
      store = tx.objectStore('records');
    const current = new Map((await wait(store.getAll())).map((r) => [r.key, r]));
    const changed = [];
    for (const [key, r] of latest) {
      const old = current.get(key);
      if (old?.dirty && !sent.has(old.op)) continue;
      if (old && !old.dirty && old.op === r.op) continue;
      if (old?.dirty && old.op !== r.op && old.updated_at !== 1) conflicts++;
      const next = { ...r, key, dirty: false };
      store.put(next);
      current.set(key, next);
      changed.push(next);
    }
    await done(tx);
    for (const r of changed) {
      const local = records.get(r.key);
      if (!local?.dirty || sent.has(local.op) || local.op === r.op) records.set(r.key, r);
    }
    more = batch.length === BATCH;
    await setMeta({
      lastSync: Date.now(),
      error: conflicts
        ? '競合した記録があります。最新の版を表示します。過去の版はシートで確認できます。'
        : '',
    });
    if (changed.length) notify('data');
  } while (more);
}

export async function backup() {
  return { version: 1, records: await wait(db.transaction('records').objectStore('records').getAll()) };
}
