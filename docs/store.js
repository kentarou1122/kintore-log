// スマホ内の保存（IndexedDB）と、スプレッドシートとの同期
import { DEFAULT_EXERCISES, acceptRemote } from './core.js';

const BATCH = 200;
const records = new Map(); // "表:id" → 記録
const meta = {};           // 接続先、同期位置など
let checkedUrl, db, syncing = null, again = false, timer;
const listeners = new Set();

const wait = (req) => new Promise((ok, ng) => { req.onsuccess = () => ok(req.result); req.onerror = () => ng(req.error); });
const done = (tx) => new Promise((ok, ng) => { tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ng(tx.error); });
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
    wait(tx.objectStore('records').getAll()), wait(tx.objectStore('meta').getAllKeys()), wait(tx.objectStore('meta').getAll())]);
  rows.forEach((r) => records.set(r.key, r));
  keys.forEach((k, i) => { meta[k] = vals[i]; });
  if (!meta.seeded) {
    // updated_at を最小にして、以前の端末で直した種目を上書きしないようにする
    await put(DEFAULT_EXERCISES.map((e) => ({ ...e, table: 'exercises', updated_at: 1, deleted: false, dirty: true })));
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
export const get = (table, id) => { const r = records.get(`${table}:${id}`); return r && !r.deleted ? r : undefined; };
export const pending = () => [...records.values()].filter((r) => r.dirty).length;
export const status = () => ({ connected: !!meta.url, syncing: !!syncing, pending: pending(), lastSync: meta.lastSync, error: meta.error || '' });
export const onChange = (fn) => listeners.add(fn);
const notify = (kind) => listeners.forEach((fn) => fn(kind));

export async function save(table, ...rows) {
  return commit(rows.map((r) => ({ ...r, table })));
}

// 1操作に伴う設定・セット・日別記録を同じトランザクションで更新する。
export async function commit(rows) {
  const now = Date.now();
  await put(rows.map((r) => {
    const table = r.table;
    const id = r.id || crypto.randomUUID();
    const old = records.get(`${table}:${id}`);
    // 端末の時計が戻っていても、必ず直前の版より新しくする
    return { ...old, ...r, id, table, deleted: false, ...(r.deleted ? { deleted: true } : {}), dirty: true, updated_at: Math.max(now, (old?.updated_at || 0) + 1) };
  }));
  scheduleSync();
}
export const remove = (table, id) => save(table, { id, deleted: true });
export const restore = (table, id) => save(table, { id });

/* ---------- 通信 ---------- */

const MESSAGES = {
  auth: '合言葉が違います。接続コードを貼り直してください',
  no_key: 'Apps ScriptにGEMINI_API_KEYが設定されていません',
  quota: 'Geminiの無料枠の上限です。時間をおくか、手入力してください',
  bad_answer: 'AIの答えを読み取れませんでした。もう一度試すか、手入力してください',
  gemini: 'Geminiでエラーが起きました。APIキーとモデル名を確認してください',
  too_large: '写真が大きすぎます',
  offline: '通信できません。電波のある所でもう一度試してください',
};

export async function api(action, data = {}, conn = meta) {
  if (!conn.url) throw new Error('スプレッドシートに未接続です。設定画面で接続してください');
  let json;
  try {
    // text/plain にすると事前確認の通信が不要になり、Apps Scriptで受け取れる
    const res = await fetch(conn.url, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, action, token: conn.token }), signal: AbortSignal.timeout(90000),
    });
    json = await res.json();
  } catch { throw new Error(MESSAGES.offline); }
  if (!json.ok) throw new Error((MESSAGES[json.error] || 'エラーが起きました') + (json.message ? `（${json.message}）` : ''));
  return json;
}

export async function connect({ url, token }) {
  const info = await api('ping', {}, { url, token });
  if (info.schema !== 2) throw new Error('Apps Scriptを更新して初期設定を実行してください');
  checkedUrl = url;
  // 別のシートにつなぎ替えた時は、手元の記録を全部送り直す
  if (meta.url && meta.url !== url) await put([...records.values()].map((r) => ({ ...r, dirty: true })));
  await setMeta({ url, token, cursor: 0, error: '' });
  await sync();
  return info;
}
export const ping = () => api('ping');
export async function refetch() { await setMeta({ cursor: 0 }); return sync(); }

export function scheduleSync() {
  notify('status');
  clearTimeout(timer);
  timer = setTimeout(() => sync(), 1500);
}

export function sync() {
  if (!meta.url) return Promise.resolve();
  if (syncing) { again = true; return syncing; }
  syncing = run().finally(() => {
    syncing = null;
    notify('status');
    if (again) { again = false; scheduleSync(); }
  });
  notify('status');
  return syncing;
}

async function run() {
  try {
    let batch, changed = false;
    do {
      const url = meta.url;
      if (checkedUrl !== url) {
        const info = await ping();
        if (url !== meta.url) return;
        if (info.schema !== 2) throw new Error('Apps Scriptを更新して初期設定を実行してください');
        checkedUrl = url;
      }
      batch = [...records.values()].filter((r) => r.dirty).slice(0, BATCH);
      const sent = new Map(batch.map((r) => [r.key, r.updated_at]));
      const res = await api('sync', { since: meta.cursor || 0, records: batch.map(({ key, dirty, ...r }) => r) });
      if (meta.url !== url) return; // 通信中に接続先が変わった
      const next = new Map();
      for (const [key, at] of sent) {
        const cur = records.get(key);
        if (cur.updated_at === at) next.set(key, { ...cur, dirty: false }); // 送信中に直したものは未送信のまま
      }
      for (const r of res.records) {
        const key = keyOf(r);
        if (acceptRemote(next.get(key) || records.get(key))) next.set(key, { ...r, dirty: false });
      }
      if (next.size) { await put([...next.values()]); changed = true; }
      await setMeta({ cursor: res.cursor, lastSync: Date.now(), error: '' });
    } while (batch.length === BATCH);
    if (changed) notify('data');
  } catch (e) {
    await setMeta({ error: e.message });
  }
}
