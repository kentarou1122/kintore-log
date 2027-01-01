let DB,
  Core,
  hydrated = false,
  baseline = new Map(),
  writing = Promise.resolve(),
  failure = '',
  refreshNeeded = false;
const liftIds = [
  'goblet',
  'bulgarian',
  'pushup',
  'shoulderpress',
  'single_rdl',
  'hiplift',
  'row',
  'curl',
  'plank',
  'side_plank',
];
const earlier = [],
  bodyKeys = {},
  uuid = () => crypto.randomUUID();
const dayNumber = (date) => Core.daysBetween(iso(0), date);
const currentLogs = () => logs.filter((l) => l.date === iso(0));
const parseData = (s, d) => {
  try {
    return JSON.parse(s) || d;
  } catch {
    return d;
  }
};
// 表の一部を表示しているため、画面で変更した行だけを同期する。
function readRecords() {
  const opts = parseData(DB.get('preferences', 'main')?.data, {});
  for (const key of Object.keys(prefs)) {
    if (Number.isInteger(opts[key]) && optionBook[key][1][opts[key]] != null) prefs[key] = opts[key];
  }
  mode = modes[opts.mode] ? opts.mode : 0;
  if (
    Array.isArray(opts.targets) &&
    opts.targets.length === 2 &&
    opts.targets.every((n) => Number.isInteger(n) && n >= 0 && n <= 10080)
  )
    targets.splice(0, 2, ...opts.targets);
  if (Array.isArray(opts.presets))
    presets.splice(
      0,
      presets.length,
      ...opts.presets
        .filter((p) => typeof p?.name === 'string' && Array.isArray(p.items) && p.items.every(validItem))
        .slice(0, 10),
    );
  if (Array.isArray(opts.counts))
    moves.forEach((m, k) => {
      if ([2, 3].includes(opts.counts[k])) m[4] = opts.counts[k];
    });
  actions = (Array.isArray(opts.actions) ? opts.actions : []).filter(
    (p) =>
      ['meal', 'sets'].includes(p?.type) &&
      Number.isInteger(p.i) &&
      moves[p.i] &&
      [p.id, p.before, p.after].every(Number.isInteger) &&
      [p.before, p.after].every((n) => (p.type === 'meal' ? !!modes[n] : [2, 3].includes(n))),
  );
  tipId = Math.max(0, ...actions.map((a) => a.id));
  span = [7, 28, 84][prefs.graph];
  course = prefs.course;
  const chronological = (a, b) =>
    a.date.localeCompare(b.date) ||
    a.time.localeCompare(b.time) ||
    (a.order_ms || a.updated_at) - (b.order_ms || b.updated_at);
  for (const row of DB.all('workout_sets').sort(chronological)) {
    const i = liftIds.indexOf(row.exercise_id),
      v = row.seconds ?? row.reps;
    if (!Number.isFinite(v)) continue;
    const rec = {
      id: row.id,
      date: row.date,
      time: row.time,
      i,
      v,
      n: row.set_no,
      order_ms: row.order_ms,
    };
    if (i < 0 || !row.sequence) {
      earlier.push(rec);
      continue;
    }
    const seq = parseData(row.sequence, {});
    if (
      !Number.isInteger(seq.round) ||
      !Array.isArray(seq.before) ||
      seq.before[0] !== i ||
      !seq.before.every((x) => Number.isInteger(x) && moves[x])
    ) {
      earlier.push(rec);
      continue;
    }
    logs.push({ ...rec, round: seq.round, last: !!seq.last, before: seq.before });
  }
  const available = moves
    .map((_, i) => i)
    .filter((i) => !logs.some((l) => l.i === i && l.round === Math.floor(total() / 10) && l.last));
  const pending = Array.isArray(opts.queue) ? opts.queue : [];
  queue = [...new Set([...pending.filter((i) => available.includes(i)), ...available])];
  for (const row of DB.all('body').sort(chronological)) {
    const d = dayNumber(row.date);
    if (d < -83 || d > 0 || !Number.isInteger(d)) continue;
    bodyKeys[d] = row.id;
    changes[d] = [row.weight ?? null, row.body_fat ?? null, null];
  }
  for (const row of DB.all('daily_activity')) {
    const d = dayNumber(row.date);
    if (d < -83 || d > 0 || !Number.isInteger(d)) continue;
    (changes[d] ??= [null, null, null])[2] = row.steps ?? null;
  }
  for (const row of DB.all('activities')) {
    const day = dayNumber(row.date);
    if (!Number.isInteger(day) || day < -83 || day > 0 || !kinds[row.kind]?.[row.variant]) continue;
    entries.push({ id: ++serial, key: row.id, day, k: row.kind, t: row.variant, m: row.minutes });
  }
  const groupsById = new Map();
  for (const r of DB.all('meals')
    .filter((r) => r.date === iso(0))
    .sort(chronological)) {
    const key = r.group_id || r.id;
    if (!groupsById.has(key))
      groupsById.set(key, {
        key,
        ids: [],
        items: [],
        note: r.memo || '',
        set: r.set_name || '',
        origin: r.source || '手入力',
        time: r.time,
        type: r.type,
        order_ms: r.order_ms || r.updated_at,
      });
    const m = groupsById.get(key);
    m.ids.push(r.id);
    if (r.source === 'メモ' && r.kcal == null) {
      m.note = r.memo || r.name;
      continue;
    }
    const grams = String(r.amount || '').match(/([\d.]+)\s*g/i);
    m.items.push([
      r.name,
      Number(grams?.[1]) || 0,
      r.kcal || 0,
      r.protein || 0,
      r.fat || 0,
      r.carbs || 0,
      r.amount || '',
      r.confidence || '',
    ]);
  }
  meals.push(...Array.from(groupsById.values()).reverse());
  baseline = collectRecords();
  hydrated = true;
}
function validItem(a) {
  return (
    Array.isArray(a) && typeof a[0] === 'string' && a.length >= 6 && a.slice(1, 6).every(Number.isFinite)
  );
}
function collectRecords() {
  const rows = new Map();
  function add(table, id, fields) {
    rows.set(table + ':' + id, { table, id, ...fields });
  }
  const settings = {
    ...prefs,
    mode,
    targets,
    presets,
    queue,
    counts: moves.map((m) => m[4]),
    actions: actions.slice(0, 50),
  };
  add('preferences', 'main', { data: JSON.stringify(settings) });
  for (const l of logs) {
    l.id ??= uuid();
    l.date ??= iso(0);
    l.time ??= Core.timeStr();
    l.order_ms ??= Date.now();
    const m = moves[l.i];
    add('workout_sets', l.id, {
      date: l.date,
      time: l.time,
      order_ms: l.order_ms,
      exercise_id: liftIds[l.i],
      exercise: m[0],
      load: m[2],
      set_no: l.n,
      reps: l.i < 8 ? l.v : null,
      seconds: l.i >= 8 ? l.v : null,
      sequence: JSON.stringify({ round: l.round, last: l.last, before: l.before }),
    });
  }
  for (const m of meals) {
    m.key ??= uuid();
    m.time ??= Core.timeStr();
    m.type ??= Core.mealTypeFor(m.time);
    m.ids ??= [];
    m.order_ms ??= Date.now();
    const list = m.items.length ? m.items : [[m.note, 0, null, null, null, null]];
    list.forEach(([name, g, kcal, protein, fat, carbs, amount, confidence], j) => {
      m.ids[j] ??= uuid();
      add('meals', m.ids[j], {
        date: iso(0),
        time: m.time,
        type: m.type,
        group_id: m.key,
        order_ms: m.order_ms + j,
        set_name: m.set || '',
        memo: m.note,
        name,
        amount: amount || (g ? g + 'g' : ''),
        kcal,
        protein,
        fat,
        carbs,
        source: m.origin,
        confidence: confidence || '',
      });
    });
  }
  for (const [d, [weight, fat, steps]] of Object.entries(changes)) {
    const date = iso(+d);
    if (weight != null || fat != null)
      add('body', (bodyKeys[d] ??= uuid()), { date, weight, body_fat: fat });
    if (steps != null) add('daily_activity', date, { date, steps });
  }
  for (const e of entries)
    add('activities', (e.key ??= uuid()), { date: iso(e.day), kind: e.k, variant: e.t, minutes: e.m });
  return rows;
}
function persist() {
  if (!hydrated || failure) return;
  const next = collectRecords(),
    batch = [];
  for (const [key, row] of next) {
    if (JSON.stringify(row) === JSON.stringify(baseline.get(key))) continue;
    if (row.table === 'body') batch.push({ ...row, time: Core.timeStr() });
    else if (row.table === 'daily_activity') batch.push({ ...row, source: '手入力' });
    else batch.push(row);
  }
  for (const [key, row] of baseline)
    if (!next.has(key)) batch.push({ table: row.table, id: row.id, deleted: true });
  if (!batch.length) return;
  baseline = next;
  writing = writing
    .then(() => DB.commit(batch))
    .catch(() => {
      failure = '保存に失敗しました。端末の空き容量を確認してください。';
      syncLabel();
    });
}
function syncLabel() {
  const s = DB.status(),
    msg =
      failure ||
      (s.linked && !s.connected
        ? '再認証待ち ・ 端末に保存'
        : s.error
          ? '同期エラー ・ 設定を確認'
          : s.syncing
            ? '同期中'
            : s.connected
              ? s.pending
                ? '未同期 ' + s.pending + '件'
                : '同期済み'
              : 'この端末に保存');
  if (el('storageState')) el('storageState').textContent = msg;
  if (el('syncDetails')) {
    el('syncDetails').textContent =
      (s.error || msg) +
      (s.pending ? ' ・ 送信待ち ' + s.pending + '件' : '') +
      (s.lastSync ? ' ・ 最終同期 ' + new Date(s.lastSync).toLocaleString('ja-JP') : '');
    if (!s.connected && el('cloudState')?.textContent === '接続中' && !googleBusy) render();
  }
  el('saveAlert').textContent =
    failure || (refreshNeeded ? '同期した記録があります。再読み込みで反映します。' : '');
}
function openDetails(name) {
  writing.then(() => {
    if (!failure) location.href = 'details.html#' + name;
  });
}
async function boot() {
  [DB, Core] = await Promise.all([import('./store.js'), import('./core.js')]);
  await DB.open();
  if (DB.status().connected && navigator.onLine) {
    await Promise.race([DB.sync(), new Promise((ok) => setTimeout(ok, 1800))]);
  }
  readRecords();
  page = location.hash === '#settings' ? 'settings' : 'home';
  render();
  DB.onChange((kind) => {
    if (kind === 'data' && remoteDifference()) {
      if (page === 'settings' && !session && !DB.pending()) {
        logs.length = 0;
        earlier.length = 0;
        meals.length = 0;
        entries.length = 0;
        for (const obj of [bodyKeys, changes]) for (const k of Object.keys(obj)) delete obj[k];
        readRecords();
        render();
      } else refreshNeeded = true;
    }
    syncLabel();
  });
  window.addEventListener('online', () => DB.sync());
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (!session && Core.dateStr() !== iso(0)) writing.then(() => location.reload());
      else DB.sync();
    }
  });
  setInterval(() => {
    if (Core.dateStr() !== iso(0) && !session) writing.then(() => location.reload());
  }, 20000);
  if ('serviceWorker' in navigator) {
    const reg = await navigator.serviceWorker.register('./sw.js');
    function upgrade() {
      if (reg.waiting && navigator.serviceWorker.controller) {
        el('upgrade').hidden = false;
        el('upgrade').onclick = async () => {
          await writing;
          reg.waiting.postMessage('update');
        };
      }
    }
    upgrade();
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w?.addEventListener('statechange', upgrade);
    });
    const controlled = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (controlled) location.reload();
    });
  }
}
function remoteDifference() {
  return (
    ['workout_sets', 'body', 'meals', 'activities', 'preferences'].some((t) =>
      DB.all(t).some((r) => !baseline.has(t + ':' + r.id)),
    ) ||
    [...baseline.values()].some((r) => {
      const actual = DB.get(r.table, r.id);
      if (!actual) return true;
      return Object.keys(r).some((k) => String(r[k] ?? '') !== String(actual[k] ?? ''));
    }) ||
    DB.all('daily_activity').some(
      (r) => r.steps != null && dayNumber(r.date) >= -83 && !baseline.has('daily_activity:' + r.id),
    )
  );
}

let analysisNote = '',
  analysisRequest = 0;
async function analyze() {
  if (!photo && !note.trim()) {
    alert('写真を選ぶか食べたものを入力してください。');
    return;
  }
  if (!DB.status().ai) {
    alert('AI解析は未接続です。メモや手入力は接続なしで使えます。');
    return;
  }
  if (
    !confirm(
      '写真と補足を解析のためGoogleに送ります。無料枠では製品改善に使われる場合があります。個人情報を含めないでください。',
    )
  )
    return;
  const request = ++analysisRequest;
  go('waiting');
  try {
    const image = photo ? await shrink(await (await fetch(photo)).blob()) : '';
    if (request !== analysisRequest || page !== 'waiting') return;
    const r = await DB.api('analyzeMeal', { image, text: note });
    if (request !== analysisRequest || page !== 'waiting') return;
    if (!r.items?.length)
      throw new Error(r.note || '食品を識別できませんでした。補足を入力してください。');
    draft = r.items.map((a) => [
      a.name,
      Number(a.amount.match(/([\d.]+)\s*g/i)?.[1]) || 0,
      a.kcal,
      a.protein,
      a.fat,
      a.carbs,
      a.amount,
      a.confidence,
    ]);
    analysisNote = r.note || '';
    origin = photo ? '写真' : '文字';
    release();
    go('review');
  } catch (e) {
    if (request === analysisRequest && page === 'waiting') {
      go('preview');
      alert(e.message);
    }
  }
}
function manualMeal() {
  resetMeal();
  origin = '手入力';
  go('review');
  addItem();
}
function deleteMeal(k) {
  if (confirm('この食事を削除しますか？')) {
    meals.splice(k, 1);
    resetMeal();
    render();
  }
}
let googleBusy = false;
function connectPanel() {
  const s = DB.status();
  return `<section class="settingsGroup service">
 <div><b>Googleスプレッドシート</b><small id="cloudState">${s.connected ? '接続中' : s.linked ? '再認証待ち' : '未接続'}</small></div>
 <p id="syncDetails" class="explain"></p>
 <p class="explain">記録は端末に保存します。認証中は自分の非公開シートに同期します。画面の再読み込みや認証期限後は再ログインが必要です。</p>
 <p class="explain">編集・削除前の内容もシートの履歴に残ります。共有端末では利用しないでください。</p>
 ${
   s.connected
     ? `${btn('今すぐ同期', 'syncGoogle()', 'soft')}${btn('この画面の同期を停止', 'pauseGoogle()', 'soft')}`
     : `<section class="googleSetup">
 ${s.linked ? '' : '<p>初回だけ、同じGoogle Cloudプロジェクトの設定を入力し、「筋トレログ」を選択します。</p><label>OAuth クライアントID<input id="clientId" autocapitalize="none" autocomplete="off" placeholder="末尾が .apps.googleusercontent.com"></label><label>Google Picker 用の制限付きキー<input id="pickerKey" type="password" autocomplete="off" placeholder="このキーは保存しません"></label>'}
 <button class="btn" type="button" onclick="prepareGoogle(this)">Google連携を準備</button></section>`
 }
 ${btn('端末の記録を書き出す', 'exportRecords()', 'soft')}
 ${btn('栄養目標・追加種目 ›', "openDetails('settings')", 'soft')}
 ${btn('過去の記録・編集 ›', "openDetails('history')", 'soft')}
 <p class="explain">AI解析と歩数の自動取得は未接続です。</p></section>`;
}
async function prepareGoogle(button) {
  button.disabled = true;
  try {
    await DB.prepare();
    button.textContent = 'Googleでログイン';
    button.onclick = loginGoogle;
  } catch (e) {
    alert(e.message);
  } finally {
    button.disabled = false;
  }
}
async function loginGoogle() {
  if (googleBusy) return;
  googleBusy = true;
  this.disabled = true;
  try {
    await DB.login(el('clientId')?.value || '', el('pickerKey')?.value || '');
    if (page === 'settings') render();
  } catch (e) {
    alert(
      e instanceof TypeError || e instanceof DOMException
        ? '接続できません。通信と設定を確認し、再読み込みしてください。'
        : e.message,
    );
  } finally {
    this.disabled = false;
    googleBusy = false;
  }
}
async function syncGoogle() {
  await writing;
  if (!failure) await DB.sync();
  if (page === 'settings') render();
}
function pauseGoogle() {
  if (DB.status().syncing) return alert('同期の完了をお待ちください。');
  DB.pause();
  render();
}
async function exportRecords() {
  await writing;
  if (
    failure ||
    !confirm('削除履歴を含む記録を暗号化せずに保存します。自分専用の場所で保管してください。')
  )
    return;
  const link = document.createElement('a');
  link.download = 'kintore-' + iso(0) + '.json';
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(await DB.backup())], { type: 'application/json' }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

let coachBusy = false;
async function askGemini(weekly = false) {
  if (coachBusy) return;
  const question = weekly
    ? 'この週の振り返りと、次の週に無理なく続けるための提案を一つ。'
    : chatDraft.trim();
  if (!question) {
    el('question')?.focus();
    return;
  }
  if (!DB.status().ai) {
    alert('AI相談は未接続です。端末内の振り返りはそのまま利用できます。');
    return;
  }
  const [a, b] =
    weekly || chatWeek != null ? weekData(weekly ? weekNo : chatWeek) : [report(0, 7), report(-7, 7)];
  const summary = {
    period: periodLabel(a),
    sets: a.sessions.length,
    previous: b.sessions.length,
    days: a.days,
    best: moves.map((m, i) => [m[0], b.best[i], a.best[i], unit(i)]),
    stretch: minutes(0, a.range[0], a.range.at(-1)),
    cardio: minutes(1, a.range[0], a.range.at(-1)),
    foodMode: modes[mode],
  };
  if (
    !confirm(
      '相談文と期間、運動の集計・種目別ベスト・食事の記録ペースをGoogleに送ります。無料枠では製品改善に使われることがあります。個人情報や機微な内容は送らないでください。体重・体脂肪率や写真は自動で含めません。',
    )
  )
    return;
  coachBusy = true;
  chatDraft = '';
  const turn = { q: question, reply: '回答を待っています…', period: summary.period, ai: true };
  turns.push(turn);
  openTrainer('chat');
  updateChat();
  try {
    const result = await DB.api('coach', { question, summary });
    turn.reply = result.answer;
  } catch (e) {
    turn.reply = e.message;
    chatDraft = question;
  } finally {
    coachBusy = false;
    if (page === 'trainer' && trainerTab === 'chat') updateChat();
  }
}

async function shrink(file) {
  let bmp;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('この写真は読み込めませんでした。別の写真で試してください');
  }
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); // 描き直すので位置情報などは残らない
  bmp.close();
  return c.toDataURL('image/jpeg', 0.82).split(',')[1];
}
