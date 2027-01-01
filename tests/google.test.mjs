import test from 'node:test';
import assert from 'node:assert/strict';
import { columns } from '../docs/columns.js';
import { snapshot, plan, exchange, checkFile } from '../docs/sheets.js';
import * as googleSession from '../docs/google.js';

const file = {
  ownedByMe: true,
  trashed: false,
  shared: false,
  capabilities: { canEdit: true },
  mimeType: 'application/vnd.google-apps.spreadsheet',
};
const sample = {
  table: 'body',
  id: 'row',
  date: '2026-02-03',
  time: '08:00',
  weight: 60,
  body_fat: 20,
  op: 'first',
  updated_at: 20,
  deleted: false,
};
function server() {
  const sheets = Object.entries(columns).map(([title, cols], sheetId) => ({
    properties: { title, sheetId, sheetType: 'GRID', gridProperties: { columnCount: cols.length } },
    data: [
      { rowData: [{ values: cols.map(([, stringValue]) => ({ userEnteredValue: { stringValue } })) }] },
    ],
  }));
  let writes = 0;
  async function request(url, body) {
    if (url.includes('/drive/')) return file;
    if (!body) return { sheets };
    writes++;
    for (const { appendDimension, updateCells, appendCells } of body.requests) {
      const { sheetId } = appendDimension || updateCells?.start || appendCells;
      const s = sheets[sheetId];
      const rows = s.data[0].rowData;
      if (appendDimension) s.properties.gridProperties.columnCount++;
      if (updateCells) rows[0].values[updateCells.start.columnIndex] = updateCells.rows[0].values[0];
      if (appendCells) rows.push(...appendCells.rows);
    }
    return {};
  }
  return { sheets, request, writes: () => writes };
}
test('本人以外、共有中、ゴミ箱、編集不可、権限情報不足のファイルを拒否', () => {
  for (const change of [
    { shared: true },
    { shared: undefined },
    { ownedByMe: false },
    { trashed: true },
    { capabilities: {} },
    { mimeType: 'text/plain' },
  ])
    assert.throws(() => checkFile({ ...file, ...change }));
});
test('追記直後に応答を失っても再送で増えない', async () => {
  const s = server();
  await assert.rejects(
    exchange('fake', [sample], async (url, b) => {
      const data = await s.request(url, b);
      if (b) throw Error('接続断');
      return data;
    }),
    /接続断/,
  );
  const latest = await exchange('fake', [sample], s.request);
  assert.equal(s.writes(), 1);
  assert.equal(latest.get('body:row').body_fat, 20);
});
test('応答成功でも操作IDを再読込できなければ未確認', async () => {
  const s = server();
  await assert.rejects(
    exchange('fake', [sample], (url, b) => (b ? {} : s.request(url))),
    /確認できません/,
  );
});
test('同時刻は削除優先、時計が古い更新で復活しない。再編集で復元', async () => {
  const s = server();
  const del = { ...sample, deleted: true, op: 'deleted' };
  const stale = { ...sample, updated_at: 19, op: 'late' };
  for (const row of [sample, del, stale]) await exchange('fake', [row], s.request);
  assert.equal(snapshot(s.sheets).latest.get('body:row').deleted, true);
  const latest = await exchange('fake', [{ ...sample, updated_at: 21, op: 'restore' }], s.request);
  assert.equal(latest.get('body:row').deleted, false);
});
test('列変更時は送信前に停止', async () => {
  const s = server();
  s.sheets[0].data[0].rowData[0].values.reverse();
  await assert.rejects(exchange('fake', [sample], s.request), /列/);
  assert.equal(s.writes(), 0);
});
test('全8表、数式に見えるメモも文字列、同期履歴の重複は1件に統合', async () => {
  const s = server();
  const rows = Object.keys(columns).map((table) => ({ ...sample, table, op: table, memo: '=1+1' }));
  const latest = await exchange('fake', rows, s.request);
  assert.equal(latest.size, 8);
  assert.equal(latest.get('meals:row').memo, '=1+1');
  for (const sheet of s.sheets) sheet.data[0].rowData.push(sheet.data[0].rowData[1]);
  assert.equal(snapshot(s.sheets).latest.size, 8);
  assert.equal(plan(snapshot(s.sheets), rows).length, 0);
});
test('認証先・権限を限定し401で再認証待ち。トークンはURLに入れない', async (t) => {
  let opts;
  globalThis.google = {
    accounts: {
      oauth2: {
        initTokenClient: (o) => {
          opts = o;
          return { requestAccessToken: () => o.callback({ access_token: 'mock', expires_in: 3600 }) };
        },
        hasGrantedAllScopes: () => true,
      },
    },
  };
  t.after(() => {
    googleSession.stop();
    delete globalThis.google;
  });
  await googleSession.authorize('123-abc.apps.googleusercontent.com', 'fake', '', () => {});
  assert.equal(opts.scope, 'https://www.googleapis.com/auth/drive.file');
  assert.equal(opts.include_granted_scopes, false);
  await assert.rejects(googleSession.request('https://example.org/'), /通信先/);
  t.mock.method(globalThis, 'fetch', async (url, o) => {
    assert(!url.includes('mock'));
    assert.equal(o.headers.Authorization, 'Bearer mock');
    assert.equal(o.redirect, 'error');
    return { status: 401 };
  });
  await assert.rejects(googleSession.request('https://sheets.googleapis.com/'), /再認証/);
  assert.equal(googleSession.active(), false);
});
