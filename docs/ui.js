import * as C from './core.js';
import * as S from './store.js';

const $ = (sel, root = document) => root.querySelector(sel);
const view = $('#view'), dialog = $('#dialog');
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const h = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
const n = (v, d = 0) => (v == null ? '–' : Number(v).toLocaleString('ja-JP', { maximumFractionDigits: d }));

const TABS = [
  ['today', '今日', '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'],
  ['meal', '食事', '<path d="M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 1.500-2 1.500-4M14 7c0-2 1.500-2 1.500-4"/>'],
  ['workout', '筋トレ', '<path d="M8 12h8M6 7v10M18 7v10M3 9.500v5M21 9.500v5"/>'],
  ['history', '履歴', '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>'],
  ['settings', '設定', '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'],
];

const newMeal = () => ({ type: C.mealTypeFor(C.timeStr()), text: '', image: '', items: null, note: '', busy: false });
const state = {
  tab: ['history','settings','workout','meal'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today', today: C.dateStr(), date: C.dateStr(), meal: newMeal(),
  exercise: null, set: null, range: 30, day: null, steps: undefined,
};

/* ---------- 共通部品 ---------- */

let toastTimer;
function toast(msg, action, fn) {
  const el = $('#toast');
  el.innerHTML = h(msg) + (action ? `<button type="button">${h(action)}</button>` : '');
  el.hidden = false;
  if (action) $('button', el).onclick = () => { el.hidden = true; fn(); };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, action ? 8000 : 4000);
}

/** 失敗を黙って流さないための包み */
const run = (fn) => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); toast(e.message || 'エラーが起きました'); } };

async function removeRow(table, id, label) {
  await S.remove(table, id);
  render();
  toast(`${label}を削除しました`, '元に戻す', run(async () => { await S.restore(table, id); render(); }));
}

/** 入力フォームを開く。fields: [キー, 見出し, 種類, 選択肢, 必須] */
function form({ title, fields, values, onSave, onDelete }) {
  dialog.innerHTML = `<form novalidate><h2>${h(title)}</h2>${fields.map(([k, label, kind, opts]) => `
    <label class="field"><span>${h(label)}</span>${kind === 'select'
      ? `<select name="${k}">${opts.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${h(v)}"${v === values[k] ? ' selected' : ''}>${h(t)}</option>`; }).join('')}</select>`
      : `<input name="${k}" ${kind === 'num' ? 'inputmode="decimal"' : `type="${kind}"`} value="${h(values[k])}">`}</label>`).join('')}
    <p class="notice" id="ferr" hidden></p>
    <div class="actions">${onDelete ? '<button class="btn danger" type="button" id="fdel">削除</button>' : ''}
      <button class="btn" type="button" id="fcancel">やめる</button><button class="btn primary">保存</button></div></form>`;
  $('#fcancel').onclick = () => dialog.close();
  if (onDelete) $('#fdel').onclick = run(async () => { dialog.close(); await onDelete(); });
  $('form', dialog).onsubmit = run(async (e) => {
    e.preventDefault();
    const out = {};
    for (const [k, label, kind, , required] of fields) {
      const raw = e.target.elements[k].value;
      const v = kind === 'num' ? C.parseNum(raw) : raw.trim();
      const err = v === undefined ? `「${label}」は0以上の数字で入力してください` : required && (v === '' || v === null) ? `「${label}」を入力してください` : '';
      if (err) { $('#ferr').textContent = err; $('#ferr').hidden = false; e.target.elements[k].focus(); return; }
      out[k] = v;
    }
    await onSave(out);
    dialog.close();
    render();
  });
  dialog.showModal();
}

const MEAL_FIELDS = [['name', '内容', 'text', , true], ['amount', '量', 'text'], ['kcal', 'カロリー (kcal)', 'num', , true],
  ['protein', 'たんぱく質 (g)', 'num'], ['fat', '脂質 (g)', 'num'], ['carbs', '炭水化物 (g)', 'num'],
  ['type', '区分', 'select', C.MEAL_TYPES], ['date', '日付', 'date', , true]];

const editMeal = (id) => {
  const m = S.get('meals', id);
  form({ title: '食事を直す', fields: MEAL_FIELDS, values: m, onSave: (v) => S.save('meals', { id, ...v }), onDelete: () => removeRow('meals', id, m.name) });
};
const editSet = (id) => {
  const s = S.get('workout_sets', id);
  const sec = s.seconds != null;
  form({
    title: `${s.exercise} ${s.set_no}セット目`, values: s,
    fields: [['load', '重量', 'select', [...new Set([...C.LOADS, s.load])]], sec ? ['seconds', '秒数', 'num', , true] : ['reps', '回数', 'num', , true], ['memo', 'メモ', 'text'], ['date', '日付', 'date', , true]],
    onSave: (v) => S.save('workout_sets', { id, ...v }), onDelete: () => removeRow('workout_sets', id, 'セット'),
  });
};
const editBody = (id) => {
  const b = S.get('body', id);
  form({ title: '体重を直す', values: b, fields: [['weight', '体重 (kg)', 'num', , true], ['date', '日付', 'date', , true]], onSave: (v) => S.save('body', { id, ...v }), onDelete: () => removeRow('body', id, '体重') });
};
const editSteps = (date) => {
  const a = S.get('daily_activity', date);
  form({ title: `${C.dayLabel(date)}の歩数`, values: a || {}, fields: [['steps', '歩数', 'num', , true]], onSave: (v) => S.save('daily_activity', { id: date, date, steps: v.steps, source: '手入力' }) });
};
const editExercise = (id) => {
  const e = id ? S.get('exercises', id) : { kind: 'ダンベル', unit: 'reps', category: '' };
  form({
    title: id ? '種目を直す' : '種目を追加', values: e,
    fields: [['name', '種目名', 'text', , true], ['category', '部位（一覧の見出し）', 'text'], ['kind', '種別', 'select', ['自重', 'ダンベル']], ['unit', '記録するもの', 'select', [['reps', '回数'], ['seconds', '秒数']]]],
    onSave: (v) => S.save('exercises', { sort: Date.now(), ...(id ? { id } : {}), ...(id ? { sort: e.sort } : {}), ...v, category: v.category || 'その他' }),
    onDelete: id ? () => removeRow('exercises', id, e.name) : null,
  });
};

const dateLine = () => `<div class="dateline"><button class="btn" data-do="day" data-n="-1" aria-label="前の日">‹</button>
  <input type="date" id="date" aria-label="記録する日" value="${state.date}" max="${state.today}">
  <button class="btn" data-do="day" data-n="1" aria-label="次の日" ${state.date >= state.today ? 'disabled' : ''}>›</button></div>`;

const on = (table, date) => S.all(table).filter((r) => r.date === date);
const mealItem = (m) => `<li><button data-do="editMeal" data-id="${h(m.id)}"><span>${h(m.name)}<small>${h([m.type, m.amount].filter(Boolean).join('・'))}</small></span><span class="num">${n(m.kcal)} kcal<small>たんぱく質 ${n(m.protein, 1)}g</small></span></button></li>`;
const seg = (act, options, value) => `<div class="seg">${options.map(([v, t]) => `<button type="button" data-do="${act}" data-v="${h(v)}" aria-pressed="${String(v) === String(value)}">${h(t)}</button>`).join('')}</div>`;

/* ---------- 今日 ---------- */

function goal(label, value, target, unit, lead) {
  const rest = target ? target - value : null;
  const msg = target ? (rest > 0 ? `あと${n(rest)}${unit}` : rest === 0 ? '目標ぴったり' : `目標より${n(-rest)}${unit}多い`) : '';
  return `<div class="goal${lead ? ' lead' : ''}"><div>${label}</div><div class="row"><span><b>${n(value)}</b>${target ? ` / ${n(target)}` : ''} ${unit}</span><span class="sub">${msg}</span></div>
    ${target ? `<div class="bar"><i style="width:${Math.min(100, (value / target) * 100)}%"></i></div>` : ''}</div>`;
}

function todayView() {
  const t = C.sumMeals(on('meals', state.today));
  const body = C.latest(S.all('body'));
  const goals = C.targets(S.get('settings', 'main'), body?.weight);
  const act = S.get('daily_activity', state.today);
  const last = C.latest(S.all('workout_sets').filter((s) => s.date <= state.today));
  const gap = last && C.daysBetween(last.date, state.today);
  const names = last && [...new Set(on('workout_sets', last.date).map((s) => s.exercise))];
  const todayBody = C.latest(on('body', state.today));
  return `
    ${S.status().connected ? '' : '<p class="notice">記録はこのスマホの中だけにあります。<button class="link" data-do="tab" data-v="settings">スプレッドシートにつなぐ</button></p>'}
    <section class="card">${goal('たんぱく質', t.protein, goals.protein, 'g', true)}${goal('カロリー', t.kcal, goals.kcal, 'kcal')}
      <p class="sub">脂質 ${n(t.fat)}g　炭水化物 ${n(t.carbs)}g${goals.protein ? '' : '<br>体重を記録すると、たんぱく質の目安が出ます'}</p></section>
    <section class="card">${act?.steps != null ? goal('歩数', act.steps, goals.steps, '歩') : '<div>歩数</div><p class="sub">今日の歩数はまだ届いていません</p>'}
      ${act?.distance_km || act?.active_kcal ? `<p class="sub">${act.distance_km ? `${n(act.distance_km, 1)}km　` : ''}${act.active_kcal ? `活動 ${n(act.active_kcal)}kcal` : ''}</p>` : ''}
      <button class="link" data-do="editSteps" data-id="${state.today}">手で入力</button></section>
    <section class="card"><div>前回の筋トレ</div><p>${last ? `<b>${gap === 0 ? '今日' : `${gap}日前`}</b>　${h(names.slice(0, 3).join('、'))}${names.length > 3 ? `ほか${names.length - 3}種目` : ''}` : '<span class="sub">まだ記録がありません</span>'}</p>
      <button class="btn wide" data-do="tab" data-v="workout">筋トレを記録する</button></section>
    <section class="card"><form id="weight"><label class="field"><span>体重 (kg)${body ? `　前回 ${n(body.weight, 1)}kg・${C.dayLabel(body.date)}` : ''}</span>
      <input name="w" inputmode="decimal" value="${h(todayBody?.weight)}"></label><button class="btn wide">${todayBody ? '今日の体重を直す' : '体重を記録する'}</button></form></section>`;
}

/* ---------- 食事 ---------- */

function mealView() {
  const m = state.meal, list = on('meals', state.date), t = C.sumMeals(list);
  const often = C.frequentMeals(S.all('meals'));
  return `${dateLine()}${seg('mealType', C.MEAL_TYPES.map((x) => [x, x]), m.type)}
    <section class="card">
      <label class="field"><span>食べたもの（写真があれば、量などの補足だけでOK）</span><textarea id="mealText" placeholder="例：ご飯150g、鮭の塩焼き1切れ、味噌汁">${h(m.text)}</textarea></label>
      ${m.image ? `<div class="photo"><img src="data:image/jpeg;base64,${m.image}" alt="選んだ食事の写真"><button class="btn" data-do="dropPhoto">写真を外す</button></div>` : ''}
      <div class="actions"><button class="btn" data-do="pick" data-v="camera">写真を撮る</button><button class="btn" data-do="pick" data-v="album">写真を選ぶ</button></div>
      <input type="file" id="camera" accept="image/*" capture="environment" hidden><input type="file" id="album" accept="image/*" hidden>
      <button class="btn primary wide" data-do="analyze" ${m.busy ? 'disabled' : ''}>${m.busy ? '推定しています…' : 'AIで栄養を推定する'}</button>
      <button class="link" data-do="addItem">AIを使わず手で入力する</button>
    </section>
    ${m.items ? itemsView(m) : ''}
    ${often.length ? `<h2>よく食べるもの</h2><p class="sub">押すとそのまま記録します</p><div class="chips">${often.map((x) => `<button data-do="again" data-id="${h(x.id)}">${h(x.name)}${x.amount ? `（${h(x.amount)}）` : ''}</button>`).join('')}</div>` : ''}
    <h2>${state.date === state.today ? '今日' : C.dayLabel(state.date)}の食事</h2>
    ${list.length ? `<p class="sub">合計 ${n(t.kcal)}kcal　P ${n(t.protein)}g　F ${n(t.fat)}g　C ${n(t.carbs)}g</p><ul class="list">${list.sort((a, b) => C.MEAL_TYPES.indexOf(a.type) - C.MEAL_TYPES.indexOf(b.type)).map(mealItem).join('')}</ul>` : '<p class="empty">まだ記録がありません</p>'}`;
}

function itemsView(m) {
  const t = C.sumMeals(m.items);
  const cell = (i, k, label) => `<label class="field"><span>${label}</span><input data-item="${i}" data-k="${k}" inputmode="decimal" value="${h(m.items[i][k])}"></label>`;
  return `<section class="card" id="items"><h2 style="margin:0">確認して保存</h2>${m.note ? `<p class="sub">${h(m.note)}</p>` : ''}
    ${m.items.map((it, i) => `<div class="item">
      <div class="names"><label class="field"><span>内容</span><input data-item="${i}" data-k="name" value="${h(it.name)}"></label><label class="field"><span>量</span><input data-item="${i}" data-k="amount" value="${h(it.amount)}"></label></div>
      <div class="grid">${cell(i, 'kcal', 'kcal')}${cell(i, 'protein', 'たんぱく質')}${cell(i, 'fat', '脂質')}${cell(i, 'carbs', '炭水化物')}</div>
      ${it.confidence === 'low' ? '<p class="sub">自信の低い推定です。量を確かめてください</p>' : ''}${it.source !== '手入力' && C.looksOff(it) ? '<p class="sub">カロリーと栄養素の計算が合っていません（お酒を除く）</p>' : ''}
      <div class="foot"><div class="seg">${[[0.5, '半分'], [1.5, '1.5倍'], [2, '2倍']].map(([f, l]) => `<button data-do="scale" data-i="${i}" data-v="${f}">${l}</button>`).join('')}</div><button class="link" data-do="dropItem" data-i="${i}">外す</button></div></div>`).join('')}
    <p id="itemTotal">合計 <b>${n(t.kcal)}kcal</b>　たんぱく質 <b>${n(t.protein, 1)}g</b></p>
    <div class="actions"><button class="btn" data-do="addItem">1品足す</button><button class="btn primary" data-do="saveItems">${h(m.type)}食として保存する</button></div></section>`.replace('間食食', '間食');
}

async function shrink(file) {
  let bmp;
  try { bmp = await createImageBitmap(file); } catch { throw new Error('この写真は読み込めませんでした。別の写真で試してください'); }
  const k = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); // 描き直すので位置情報などは残らない
  bmp.close();
  return c.toDataURL('image/jpeg', 0.82).split(',')[1];
}

/* ---------- 筋トレ ---------- */

function workoutView() {
  const sets = S.all('workout_sets');
  const exercise = state.exercise && S.get('exercises', state.exercise);
  if (exercise) return exerciseView(exercise, sets);
  const groups = Map.groupBy(S.all('exercises').sort((a, b) => a.sort - b.sort), (e) => e.category || 'その他');
  return `${dateLine()}${[...groups].map(([cat, list]) => `<h3>${h(cat)}</h3><ul class="list">${list.map((e) => {
    const now = C.setsOn(sets, e.id, state.date), prev = C.previousSets(sets, e.id, state.date);
    const line = now.length ? `この日：${C.setsSummary(now)}` : prev.length ? `前回 ${C.dayLabel(prev[0].date)}：${C.setsSummary(prev)}` : 'まだ記録なし';
    return `<li><button data-do="openExercise" data-id="${h(e.id)}"><span>${h(e.name)}<small>${h(line)}</small></span>${now.length ? `<span class="num">${now.length}セット</span>` : ''}</button></li>`;
  }).join('')}</ul>`).join('')}
    <button class="link" data-do="editExercise">種目を追加する</button>`;
}

function exerciseView(e, sets) {
  const now = C.setsOn(sets, e.id, state.date), prev = C.previousSets(sets, e.id, state.date), s = state.set, unit = e.unit === 'seconds' ? '秒' : '回';
  return `<button class="link" data-do="closeExercise">‹ 種目一覧へ</button>
    <h2 style="margin-top:4px">${h(e.name)}</h2>
    <p class="sub">${state.date === state.today ? '' : `${C.dayLabel(state.date)}の記録として保存します<br>`}${prev.length ? `前回 ${C.dayLabel(prev[0].date)}：${h(C.setsSummary(prev))}` : now.length ? '' : '初めての種目です'}</p>
    <section class="card">${seg('load', C.LOADS.map((l) => [l, l]), s.load)}
      <div class="stepper"><button data-do="step" data-n="-1" aria-label="減らす">−</button><label><span class="sub">${s.set_no}セット目（${unit}）</span><input id="amount" inputmode="numeric" value="${h(s.amount)}"></label><button data-do="step" data-n="1" aria-label="増やす">＋</button></div>
      <label class="field"><span>メモ（任意）</span><input id="setMemo" value="${h(s.memo)}"></label>
      <div class="chips" style="margin-bottom:12px">${['ゆっくり', '片脚・片手', 'きつい', '余裕あり'].map((x) => `<button data-do="memo" data-v="${x}">${x}</button>`).join('')}</div>
      <button class="btn primary wide" data-do="saveSet">${s.set_no}セット目を記録する</button></section>
    ${now.length ? `<h2>この日の記録</h2><ul class="list">${now.map((x) => `<li><button data-do="editSet" data-id="${h(x.id)}"><span>${x.set_no}セット目<small>${h([x.load, x.memo].filter(Boolean).join('・'))}</small></span><b class="num">${C.setText(x)}</b></button></li>`).join('')}</ul>` : ''}`;
}

function prepareSet() {
  const e = S.get('exercises', state.exercise);
  if (e) state.set = { ...C.nextSet(S.all('workout_sets'), e, state.date), memo: '' };
}

/* ---------- 履歴 ---------- */

const charts = {};
function chart(id, title, series, { unit, kind, target, digits = 0 }) {
  const vals = series.filter((p) => p.value != null);
  if (!vals.length) return `<section class="card"><b>${title}</b><p class="empty">この期間の記録がありません</p></section>`;
  const W = 360, H = 170, L = 40, R = 10, T = 10, B = 24;
  let lo = 0, hi = Math.max(...vals.map((p) => p.value), target || 0) * 1.05 || 1;
  if (kind === 'line') {
    const v = vals.map((p) => p.value), mid = (Math.max(...v) + Math.min(...v)) / 2, half = Math.max(1, (Math.max(...v) - Math.min(...v)) * 0.6);
    lo = Math.floor(mid - half); hi = Math.ceil(mid + half);
  }
  const step = (W - L - R) / series.length;
  const x = (i) => L + step * (i + 0.5), y = (v) => H - B - ((v - lo) / (hi - lo)) * (H - T - B);
  const ticks = [lo, (lo + hi) / 2, hi];
  const pts = series.map((p, i) => (p.value == null ? null : [x(i), y(p.value)])).filter(Boolean);
  const bw = Math.min(24, Math.max(1.5, step - Math.min(2, step * 0.3)));
  const marks = kind === 'line'
    ? `<path class="line" d="M${pts.map((p) => p.map((q) => q.toFixed(1)).join(' ')).join('L')}"/>${pts.length <= 31 ? pts.map((p) => `<circle class="dot" cx="${p[0]}" cy="${p[1]}" r="4"/>`).join('') : ''}`
    : series.map((p, i) => { if (!p.value) return ''; const r = Math.min(4, bw / 2), top = Math.min(y(p.value), H - B - r); return `<path class="mark" d="M${x(i) - bw / 2} ${H - B}V${top + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${H - B}z"/>`; }).join('');
  charts[id] = { series, x, step, L, unit, digits };
  const avg = vals.reduce((a, p) => a + p.value, 0) / vals.length;
  const diff = vals.at(-1).value - vals[0].value;
  const lead = kind === 'line' ? `最新 ${n(vals.at(-1).value, digits)}${unit}${vals.length > 1 ? `、期間内で${diff > 0 ? '+' : ''}${n(diff, digits)}${unit}` : ''}` : `記録した${vals.length}日の平均 ${n(avg, digits)}${unit}`;
  return `<section class="card chart" data-chart="${id}"><b>${title}</b><div class="tip" data-lead="${h(lead)}">${h(lead)}</div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}の推移。${h(lead)}">
      ${ticks.map((t) => `<line class="grid" x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}"/><text x="${L - 5}" y="${y(t) + 4}" text-anchor="end">${n(t, hi - lo < 4 ? 1 : 0)}</text>`).join('')}
      ${marks}${target ? `<line class="goalline" x1="${L}" x2="${W - R}" y1="${y(target)}" y2="${y(target)}"/>` : ''}
      <line class="cursor" y1="${T}" y2="${H - B}" visibility="hidden"/>
      <text x="${L}" y="${H - 6}">${C.dayLabel(series[0].date)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${C.dayLabel(series.at(-1).date)}</text>
    </svg>${target ? `<p class="sub" style="margin:0">点線は目標の${n(target)}${unit}</p>` : ''}</section>`;
}

function historyView() {
  const from = C.addDays(state.today, 1 - state.range);
  const inRange = (r) => r.date >= from && r.date <= state.today;
  const by = (table) => Map.groupBy(S.all(table).filter(inRange), (r) => r.date);
  const meals = by('meals'), body = by('body'), acts = by('daily_activity'), sets = by('workout_sets');
  const goals = C.targets(S.get('settings', 'main'), C.latest(S.all('body'))?.weight);
  const series = (fn) => C.dailySeries(from, state.today, fn);
  const days = [...new Set([...meals.keys(), ...body.keys(), ...acts.keys(), ...sets.keys()])].sort().reverse();
  return `${seg('range', [[30, '30日'], [90, '90日'], [365, '1年']], state.range)}
    ${chart('weight', '体重', series((d) => C.latest(body.get(d) || [])?.weight), { unit: 'kg', kind: 'line', digits: 1 })}
    ${chart('protein', 'たんぱく質', series((d) => meals.has(d) ? C.sumMeals(meals.get(d)).protein : null), { unit: 'g', kind: 'bar', target: goals.protein })}
    ${chart('kcal', 'カロリー', series((d) => meals.has(d) ? C.sumMeals(meals.get(d)).kcal : null), { unit: 'kcal', kind: 'bar', target: goals.kcal })}
    ${chart('steps', '歩数', series((d) => acts.get(d)?.[0].steps), { unit: '歩', kind: 'bar', target: goals.steps })}
    <h2>日別の記録</h2>${days.length ? `<ul class="list">${days.map((d) => {
      const t = C.sumMeals(meals.get(d) || []), w = C.latest(body.get(d) || []), ss = sets.get(d) || [], a = acts.get(d)?.[0];
      const parts = [w && `${n(w.weight, 1)}kg`, ss.length && `筋トレ${ss.length}セット`, a?.steps != null && `${n(a.steps)}歩`].filter(Boolean).join('　');
      const open = state.day === d;
      return `<li><button data-do="openDay" data-id="${d}" aria-expanded="${open}"><span>${C.dayLabel(d)}<small>${parts || '食事のみ'}</small></span><span class="num">${meals.has(d) ? `${n(t.kcal)} kcal<small>たんぱく質 ${n(t.protein)}g</small>` : ''}</span></button></li>
        ${open ? `${(meals.get(d) || []).map(mealItem).join('')}${ss.map((s) => `<li><button data-do="editSet" data-id="${h(s.id)}"><span>${h(s.exercise)}<small>${h(`${s.set_no}セット目・${s.load}`)}</small></span><span class="num">${C.setText(s)}</span></button></li>`).join('')}
          ${(body.get(d) || []).map((b) => `<li><button data-do="editBody" data-id="${h(b.id)}"><span>体重</span><span class="num">${n(b.weight, 1)}kg</span></button></li>`).join('')}
          <li><button data-do="editSteps" data-id="${d}"><span>歩数</span><span class="num">${a?.steps != null ? `${n(a.steps)}歩` : '入力する'}</span></button></li>` : ''}`;
    }).join('')}</ul>` : '<p class="empty">この期間の記録がありません</p>'}`;
}

function moveCursor(e) {
  const card = e.target.closest?.('[data-chart]');
  if (!card || e.target.tagName === 'P') return;
  const svg = $('svg', card), c = charts[card.dataset.chart], box = svg.getBoundingClientRect();
  if (e.clientY < box.top) return;
  const px = ((e.clientX - box.left) / box.width) * 360;
  const i = Math.max(0, Math.min(c.series.length - 1, Math.floor((px - c.L) / c.step)));
  const p = c.series[i], cur = $('.cursor', svg);
  cur.setAttribute('x1', c.x(i)); cur.setAttribute('x2', c.x(i)); cur.setAttribute('visibility', 'visible');
  $('.tip', card).innerHTML = `${C.dayLabel(p.date)}　<b>${p.value == null ? '記録なし' : n(p.value, c.digits) + c.unit}</b>`;
}
function hideCursor(e) {
  const card = e.target.closest?.('[data-chart]');
  if (!card || card.contains(e.relatedTarget) || e.pointerType === 'touch') return;
  $('.cursor', card)?.setAttribute('visibility', 'hidden');
  const tip = $('.tip', card); if (tip) tip.textContent = tip.dataset.lead;
}

/* ---------- 設定 ---------- */

function settingsView() {
  const st = S.status(), g = S.get('settings', 'main') || {}, w = C.latest(S.all('body'))?.weight, i = state.steps;
  return `<section class="card"><h2 style="margin-top:0">スプレッドシート</h2>
      <p>${st.connected ? `接続済み${st.lastSync ? `（最終同期 ${new Date(st.lastSync).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}）` : ''}` : '未接続'}${st.pending ? `　未送信 ${st.pending}件` : ''}</p>
      ${st.error ? `<p class="notice">${h(st.error)}</p>` : ''}
      <form id="connect"><label class="field"><span>接続コード${st.connected ? '（つなぎ直す時だけ）' : ''}</span><input name="code" type="password" autocomplete="off"></label><button class="btn wide ${st.connected ? '' : 'primary'}">接続する</button></form>
      ${st.connected ? '<div class="actions"><button class="btn" data-do="check">連携を確認</button><button class="btn" data-do="refetch">シートから読み直す</button></div>' : ''}
      ${i ? `<p class="sub">Gemini：${i.gemini ? 'キー設定済み' : 'キー未設定'}<br>歩数：${i.steps ? `${new Date(i.steps.at).toLocaleString('ja-JP')}　${h(i.steps.message)}` : 'まだ届いていません'}</p>` : ''}</section>
    <section class="card"><h2 style="margin-top:0">1日の目標</h2><form id="goals">
      <label class="field"><span>カロリー (kcal)</span><input name="kcal" inputmode="numeric" value="${h(g.kcal)}"></label>
      <label class="field"><span>たんぱく質 (g)　空欄なら体重×1.6g${w ? `＝${Math.round(w * 1.6)}g` : ''}</span><input name="protein" inputmode="numeric" value="${h(g.protein)}"></label>
      <label class="field"><span>歩数</span><input name="steps" inputmode="numeric" value="${h(g.steps)}"></label><button class="btn wide">目標を保存する</button></form></section>
    <h2>種目</h2><ul class="list">${S.all('exercises').sort((a, b) => a.sort - b.sort).map((e) => `<li><button data-do="editExercise" data-id="${h(e.id)}"><span>${h(e.name)}<small>${h(`${e.category}・${e.kind}`)}</small></span></button></li>`).join('')}</ul>
    <button class="link" data-do="editExercise">種目を追加する</button>`;
}

/* ---------- 操作 ---------- */

const actions = {
  tab: (d) => go(d.v),
  day: (d) => setDate(C.addDays(state.date, Number(d.n))),
  editMeal: (d) => editMeal(d.id), editSet: (d) => editSet(d.id), editBody: (d) => editBody(d.id),
  editSteps: (d) => editSteps(d.id), editExercise: (d) => editExercise(d.id),

  mealType: (d) => { state.meal.type = d.v; render(); },
  pick: (d) => $(`#${d.v}`).click(),
  dropPhoto: () => { state.meal.image = ''; render(); },
  async analyze() {
    const m = state.meal;
    if (m.busy) return;
    if (!m.text.trim() && !m.image) throw new Error('写真か、食べたものの文字を入れてください');
    m.busy = true; render();
    try {
      const r = await S.api('analyzeMeal', { text: m.text, image: m.image });
      if (!r.items.length) { toast(r.note || '食べ物を見つけられませんでした'); return; }
      m.items = r.items.map((x) => ({ ...x, source: m.image ? '写真' : '文字' }));
      m.note = [r.note, r.dropped ? `読み取れない値の${r.dropped}品を除きました` : ''].filter(Boolean).join('　');
    } finally {
      m.busy = false;
      if (state.meal === m && state.tab === 'meal') { render(); $('#items')?.scrollIntoView({ block: 'start' }); }
    }
  },
  addItem() {
    (state.meal.items ||= []).push({ name: state.meal.items?.length ? '' : state.meal.text.trim(), amount: '', kcal: '', protein: '', fat: '', carbs: '', source: '手入力' });
    render();
    [...view.querySelectorAll('[data-k=name]')].at(-1).focus();
  },
  dropItem: (d) => { state.meal.items.splice(d.i, 1); if (!state.meal.items.length) state.meal.items = null; render(); },
  scale: (d) => {
    const it = state.meal.items[d.i], f = Number(d.v), num = {};
    for (const k of ['kcal', 'protein', 'fat', 'carbs']) num[k] = C.parseNum(it[k]) || 0;
    const label = { 0.5: '半分', 1.5: '1.5倍', 2: '2倍' }[d.v];
    state.meal.items[d.i] = { ...C.scaleItem({ ...it, ...num }, f), amount: `${it.amount || '1人前'}の${label}` };
    render();
  },
  async saveItems() {
    const rows = state.meal.items.map((it) => {
      const o = { name: it.name.trim(), amount: it.amount.trim(), source: it.source, confidence: it.confidence || '' };
      if (!o.name) throw new Error('内容が空の品があります');
      for (const k of ['kcal', 'protein', 'fat', 'carbs']) {
        o[k] = C.parseNum(it[k]);
        if (o[k] === undefined) throw new Error(`「${o.name}」の数値を確かめてください`);
      }
      if (o.kcal === null) throw new Error(`「${o.name}」のカロリーを入れてください`);
      return { ...o, date: state.date, time: C.timeStr(), type: state.meal.type };
    });
    await S.save('meals', ...rows);
    state.meal = { ...newMeal(), type: state.meal.type };
    render(); toast(`${rows.length}品を記録しました`);
  },
  async again(d) {
    const { name, amount, kcal, protein, fat, carbs } = S.get('meals', d.id);
    const id = crypto.randomUUID();
    await S.save('meals', { id, name, amount, kcal, protein, fat, carbs, source: '履歴', confidence: '', date: state.date, time: C.timeStr(), type: state.meal.type });
    render(); toast(`${name}を記録しました`, '取り消す', run(async () => { await S.remove('meals', id); render(); }));
  },

  openExercise: (d) => { state.exercise = d.id; prepareSet(); render(); scrollTo(0, 0); },
  closeExercise: () => { state.exercise = null; render(); },
  load: (d) => { state.set.load = d.v; render(); },
  step: (d) => { state.set.amount = Math.max(0, (C.parseNum(state.set.amount) || 0) + Number(d.n) * (S.get('exercises', state.exercise).unit === 'seconds' ? 5 : 1)); $('#amount').value = state.set.amount; },
  memo: (d) => { const p = state.set.memo.split('、').filter(Boolean); state.set.memo = (p.includes(d.v) ? p.filter((x) => x !== d.v) : [...p, d.v]).join('、'); $('#setMemo').value = state.set.memo; },
  async saveSet() {
    const e = S.get('exercises', state.exercise), s = state.set, v = C.parseNum(s.amount);
    if (!v) throw new Error(e.unit === 'seconds' ? '秒数を入れてください' : '回数を入れてください');
    await S.save('workout_sets', { date: state.date, time: C.timeStr(), exercise_id: e.id, exercise: e.name, load: s.load, set_no: s.set_no, reps: e.unit === 'seconds' ? null : v, seconds: e.unit === 'seconds' ? v : null, memo: s.memo.trim() });
    toast(`${s.set_no}セット目を記録しました`);
    prepareSet(); render();
  },

  range: (d) => { state.range = Number(d.v); render(); },
  openDay: (d) => { state.day = state.day === d.id ? null : d.id; render(); },
  async check() { state.steps = await S.ping(); render(); toast('接続できています'); },
  async refetch() { await S.refetch(); render(); const e = S.status().error; toast(e || 'シートの内容を読み直しました'); },
};

const submits = {
  async weight(f) {
    const v = C.parseNum(f.w.value);
    if (!v || v < 20 || v > 300) throw new Error('体重は20〜300の数字で入力してください');
    const old = C.latest(on('body', state.today));
    await S.save('body', { ...(old ? { id: old.id } : {}), date: state.today, time: C.timeStr(), weight: v });
    render(); toast('体重を記録しました');
  },
  async goals(f) {
    const o = { id: 'main' };
    for (const k of ['kcal', 'protein', 'steps']) { o[k] = C.parseNum(f[k].value); if (o[k] === undefined) throw new Error('目標は0以上の数字で入力してください'); }
    await S.save('settings', o); render(); toast('目標を保存しました');
  },
  async connect(f) {
    const c = C.decodeConnection(f.code.value);
    if (!c) throw new Error('接続コードが正しくありません。全体をコピーできているか確かめてください');
    toast('接続しています…');
    state.steps = await S.connect(c); render(); toast(S.status().error || 'つながりました');
  },
};

function setDate(d) {
  if (!d || d > state.today) return;
  state.date = d; if (state.exercise) prepareSet(); render();
}
function go(tab) { state.tab = tab; state.exercise = null; render(); scrollTo(0, 0); }

view.addEventListener('click', (e) => {
  const b = e.target.closest('[data-do]');
  if (!b) return;
  if (b.type === 'submit' && b.form) e.preventDefault();
  run(async () => {
    // 二度押しで同じ記録が増えないよう、保存が終わるまで押せなくする
    const saving = ['saveItems', 'saveSet', 'again'].includes(b.dataset.do);
    if (saving) b.disabled = true;
    try { await actions[b.dataset.do](b.dataset); } finally { if (saving) b.disabled = false; }
  })();
});
view.addEventListener('submit', (e) => { e.preventDefault(); run(submits[e.target.id])(e.target.elements); });
view.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'mealText') state.meal.text = t.value;
  else if (t.id === 'amount') state.set.amount = t.value;
  else if (t.id === 'setMemo') state.set.memo = t.value;
  else if (t.dataset.item) {
    state.meal.items[t.dataset.item][t.dataset.k] = t.value;
    const s = C.sumMeals(state.meal.items.map((x) => ({ kcal: C.parseNum(x.kcal), protein: C.parseNum(x.protein) })));
    $('#itemTotal').innerHTML = `合計 <b>${n(s.kcal)}kcal</b>　たんぱく質 <b>${n(s.protein, 1)}g</b>`;
  }
});
view.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'date') setDate(t.value);
  if (t.type === 'file' && t.files[0]) run(async () => { state.meal.image = await shrink(t.files[0]); render(); })();
});
view.addEventListener('pointermove', moveCursor);
view.addEventListener('pointerdown', moveCursor);
view.addEventListener('pointerout', hideCursor);

/* ---------- 描画と起動 ---------- */

const VIEWS = { today: todayView, meal: mealView, workout: workoutView, history: historyView, settings: settingsView };
function render() {
  $('#title').textContent = state.tab === 'today' ? C.dayLabel(state.today) : TABS.find((t) => t[0] === state.tab)[1];
  $('#tabs').innerHTML = TABS.map(([id, label, icon]) => `<button type="button" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>${label}</button>`).join('');
  view.innerHTML = VIEWS[state.tab]();
  renderSync();
}
function renderSync() {
  const st = S.status(), el = $('#sync');
  el.hidden = !st.connected;
  el.classList.toggle('bad', !!st.error);
  el.textContent = st.syncing ? '同期中…' : st.error ? `同期できていません${st.pending ? `（${st.pending}件）` : ''}` : st.pending ? `未送信 ${st.pending}件` : '同期済み';
}
$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) go(b.dataset.tab); });
$('#sync').addEventListener('click', async () => { await S.sync(); toast(S.status().error || '同期しました'); });

/** 入力の途中で画面を作り直さない */
const typing = () => dialog.open || (view.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName));
S.onChange((kind) => { if (kind === 'data' && !typing() && !state.meal.busy) render(); else renderSync(); });

function wake() {
  const now = C.dateStr();
  if (now !== state.today) { // 日付が変わったら「今日」を進める
    if (state.date === state.today) state.date = now;
    state.today = now;
    if (!typing()) render();
  }
  S.sync();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
addEventListener('online', wake);
setInterval(() => { if (!document.hidden) wake(); }, 5 * 60000);

async function setupWorker() {
  if (!('serviceWorker' in navigator)) return;
  const reg = await navigator.serviceWorker.register('sw.js');
  let reloading = false;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloading) { reloading = true; location.reload(); } });
  const offer = (w) => { if (w && navigator.serviceWorker.controller) toast('新しい版があります', '更新する', () => w.postMessage('update')); };
  offer(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
}

try {
  await S.open();
  render();
  S.sync();
  setupWorker().catch(console.error);
} catch (e) {
  console.error(e);
  view.innerHTML = '<p class="notice">スマホ内の保存場所を開けませんでした。シークレットモードを使っている場合は、通常のタブで開いてください。</p>';
}
