import { columns } from './columns.js';

const names = Object.keys(columns);
const invalid = () => {
  throw Error('シートの列・記録形式が一致しません。書き込みを止めました。');
};
const key = (r) => r.table + ':' + r.id;
const opColumn = '操作ID';
const cell = (v) => ({
  userEnteredValue: {
    [typeof v === 'boolean' ? 'boolValue' : typeof v === 'number' ? 'numberValue' : 'stringValue']: v,
  },
});

export function checkFile(f) {
  if (
    !f.ownedByMe ||
    f.shared !== false ||
    f.trashed !== false ||
    f.mimeType !== 'application/vnd.google-apps.spreadsheet' ||
    !f.capabilities?.canEdit
  )
    throw Error('自分が所有する非公開のスプレッドシートだけを選んでください。');
}

export function snapshot(sheets) {
  const latest = new Map(),
    operations = new Map(),
    layout = new Map();
  for (const table of names) {
    const sheet = sheets.find((s) => s.properties.title === table);
    const rows = sheet?.data?.[0]?.rowData;
    if (!rows?.[0]?.values || sheet.properties.sheetType !== 'GRID') invalid();
    const read = (c) => {
      const v = c?.userEnteredValue;
      if (v?.formulaValue != null) invalid();
      return v?.stringValue ?? v?.numberValue ?? v?.boolValue ?? '';
    };
    const header = rows[0].values.map(read);
    const cols = columns[table];
    if (
      cols.some(([, label], i) => label !== header[i]) ||
      (header[cols.length] && header[cols.length] !== opColumn) ||
      header.slice(cols.length + 1).some(Boolean)
    )
      invalid();
    layout.set(table, { ...sheet.properties, add: !header[cols.length] });
    for (const row of rows.slice(1)) {
      const a = (row.values || []).map(read);
      if (a.every((v) => v === '')) continue;
      const r = { table };
      cols.forEach(([name, , type], i) => {
        const value = a[i] ?? '';
        if (type === 'number') {
          if (value !== '' && !Number.isFinite(value)) invalid();
          r[name] = value === '' ? null : value;
        } else if (type === 'bool') {
          if (value !== '' && typeof value !== 'boolean') invalid();
          r[name] = value === true;
        } else {
          if (typeof value !== 'string') invalid();
          r[name] = value;
        }
      });
      if (
        !r.id ||
        !Number.isSafeInteger(r.updated_at) ||
        r.updated_at < 1 ||
        (r.date != null && !/^\d{4}-\d\d-\d\d$/.test(r.date)) ||
        (r.time && !/^\d\d:\d\d(:\d\d)?$/.test(r.time))
      )
        invalid();
      r.op = a[cols.length];
      if (typeof r.op !== 'string' || !r.op || !header[cols.length]) invalid();
      const signature = JSON.stringify(r);
      if (operations.has(r.op) && operations.get(r.op) !== signature) invalid();
      operations.set(r.op, signature);
      const old = latest.get(key(r));
      // 同じ時刻なら削除を優先し、残りは操作IDで決める。
      if (
        !old ||
        r.updated_at > old.updated_at ||
        (r.updated_at === old.updated_at && (r.deleted !== old.deleted ? r.deleted : r.op > old.op))
      )
        latest.set(key(r), r);
    }
  }
  return { latest, operations, layout };
}

export function plan(state, pending) {
  const requests = [];
  for (const [table, { sheetId, gridProperties, add }] of state.layout) {
    const cols = columns[table];
    const rows = [];
    for (const r of pending) {
      if (r.table !== table) continue;
      if (state.operations.has(r.op)) {
        const existing = JSON.parse(state.operations.get(r.op));
        if (key(existing) !== key(r) || existing.updated_at !== r.updated_at) invalid();
        continue;
      }
      if (!r.op || !r.id) invalid();
      if (r.updated_at === 1 && state.latest.has(key(r))) continue;
      const values = cols.map(([name, , type]) => {
        let v = name === 'synced_at' ? r.updated_at : r[name];
        if (v == null) return cell('');
        if (type === 'number' && !Number.isFinite(v)) invalid();
        if (type === 'bool') v = !!v;
        if (type !== 'number' && type !== 'bool') v = String(v);
        if (typeof v === 'string' && v.length > 49000) invalid();
        return cell(v);
      });
      rows.push({ values: [...values, cell(r.op)] });
    }
    if (!rows.length) continue;
    if (add) {
      if (gridProperties.columnCount <= cols.length)
        requests.push({ appendDimension: { sheetId, dimension: 'COLUMNS', length: 1 } });
      requests.push({
        updateCells: {
          start: { sheetId, rowIndex: 0, columnIndex: cols.length },
          rows: [{ values: [cell(opColumn)] }],
          fields: 'userEnteredValue',
        },
      });
    }
    requests.push({ appendCells: { sheetId, rows, fields: 'userEnteredValue' } });
  }
  return requests;
}

export async function exchange(id, pending, request, approve) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) invalid();
  const file = await request(
    'https://www.googleapis.com/drive/v3/files/' +
      id +
      '?fields=name,ownedByMe,shared,trashed,mimeType,capabilities(canEdit)',
  );
  checkFile(file);
  const url = 'https://sheets.googleapis.com/v4/spreadsheets/' + id;
  const query = new URLSearchParams({
    fields:
      'sheets(properties(sheetId,title,sheetType,gridProperties(columnCount)),data(rowData(values(userEnteredValue))))',
  });
  for (const name of names) query.append('ranges', "'" + name + "'");
  const read = async () => snapshot((await request(url + '?' + query)).sheets);
  let state = await read();
  if (pending.some((r) => !names.includes(r.table))) invalid();
  const requests = plan(state, pending);
  if (approve) await approve(file.name);
  if (requests.length) {
    await request(url + ':batchUpdate', { requests });
    state = await read();
  }
  for (const r of pending) {
    if (!state.operations.has(r.op) && !(r.updated_at === 1 && state.latest.has(key(r))))
      throw Error('書き込みを確認できません。未送信の記録を残しました。');
  }
  return state.latest;
}
