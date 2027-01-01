let metric = 0,
  span = 28,
  selected = 0,
  undoDay = null;
const anchor = new Date();
anchor.setHours(12, 0, 0, 0);
function dateOf(n) {
  let d = new Date(anchor);
  d.setDate(d.getDate() + n);
  return d;
}
function iso(n) {
  let d = dateOf(n);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
function md(n) {
  let d = dateOf(n);
  return d.getMonth() + 1 + '/' + d.getDate();
}
const days = Array.from({ length: 84 }, (_, i) => i - 83),
  changes = {};
const values = (n) => changes[n] ?? [null, null, null];
const fmt = (v, k = metric) =>
  v == null ? '—' : k === 2 ? Math.round(v).toLocaleString('ja-JP') : v.toFixed(1);
function avg(ds) {
  const list = ds.map((n) => values(n)[metric]).filter((v) => v != null);
  return { v: list.length ? list.reduce((a, b) => a + b, 0) / list.length : null, count: list.length };
}
function groups() {
  let size = span === 84 ? 7 : 1;
  return days
    .slice(-span)
    .filter((_, i) => i % size === 0)
    .map((n) => ({ n, end: n + size - 1, ...avg(Array.from({ length: size }, (_, j) => n + j)) }));
}
function focusMetric(k) {
  metric = k;
  selected = 0;
  go('body');
}
function chooseSpan(s) {
  span = s;
  selected = 0;
  render();
}
function chart() {
  const points = groups(),
    vs = points.map((p) => p.v).filter((v) => v != null);
  if (!vs.length)
    return '<div class="empty">この期間の' + labels[metric] + 'はまだ記録されていません。</div>';
  let lo = metric === 2 ? 0 : Math.floor((Math.min(...vs) - 0.2) * 2) / 2,
    hi =
      metric === 2
        ? Math.max(1000, Math.ceil(Math.max(...vs) / 2000) * 2000)
        : Math.ceil((Math.max(...vs) + 0.2) * 2) / 2;
  const step = 260 / (points.length - 1),
    x = (j) => 46 + j * step,
    y = (v) => 143 - (124 * (v - lo)) / (hi - lo),
    idx = points.findIndex((p) => p.end === selected),
    active = points[idx] || points.at(-1);
  let plot = '',
    grid = '',
    hit = '',
    shade = '';
  for (let i = 0; i <= 2; i++) {
    const v = lo + (i * (hi - lo)) / 2;
    grid += `<path d="M39 ${y(v)}H315" stroke="#dae6e3" stroke-dasharray="3 3"/><text x="34" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`;
  }
  points.forEach(({ v, n, end }, j) => {
    const cx = x(j),
      cy = y(v),
      prev = points[j - 1]?.v;
    if (j === 0 || j === points.length - 1 || j === Math.floor(points.length / 2))
      grid += `<text x="${cx}" y="166" text-anchor="middle">${md(end)}</text>`;
    if (v != null) {
      if (metric === 2)
        plot += `<rect x="${cx - Math.min(step * 0.36, 11)}" y="${cy}" width="${Math.min(step * 0.72, 22)}" height="${Math.max(1, 143 - cy)}" rx="2" fill="var(--tone)" opacity="${j === idx ? 1 : 0.7}"/>`;
      else if (prev != null) {
        shade += `<path d="M${cx - step} 143V${y(prev)}L${cx} ${cy}V143Z" fill="url(#wash)"/>`;
        plot += `<path d="M${cx - step} ${y(prev)}L${cx} ${cy}" fill="none" stroke="var(--tone)" stroke-width="2.4"/>`;
      }
      if (metric !== 2 || j === idx || v === 0)
        plot += `<circle cx="${cx}" cy="${cy}" r="${j === idx ? 5 : span === 28 ? 2.6 : 3.8}" fill="var(--tone)" stroke="white" stroke-width="1.2"/>`;
    }
    hit += `<rect x="${cx - step / 2}" y="0" width="${step}" height="177" fill="transparent" onclick="markDay(${end})"/>`;
  });
  return `<svg viewBox="0 0 328 176" aria-label="${labels[metric]}の推移" class="graph"><defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="var(--tone)" stop-opacity=".17"/><stop offset="1" stop-color="var(--tone)" stop-opacity=".02"/></linearGradient></defs>${grid}${shade}<path d="M${x(idx)} 9V145" stroke="var(--tone)" opacity=".45"/>${plot}${hit}</svg><div class="row readout"><button aria-label="前へ" onclick="markDay(${points[idx - 1]?.end})" ${idx <= 0 ? 'disabled' : ''}>‹</button><div class="center">${span === 84 ? md(active.n) + '〜' + md(active.end) + ' 平均' : md(active.end)}　<b>${active.v == null ? '未記録' : fmt(active.v) + ' ' + units[metric]}</b></div><button aria-label="次へ" onclick="markDay(${points[idx + 1]?.end})" ${idx === points.length - 1 ? 'disabled' : ''}>›</button></div>`;
}
function markDay(n) {
  selected = n;
  el('chart').innerHTML = chart();
}
function bodyPage() {
  let now = avg(days.slice(-7)),
    last = avg(days.slice(-14, -7)),
    diff = now.v == null || last.v == null ? null : Number((now.v - last.v).toFixed(metric === 2 ? 0 : 1));
  const first = days
    .slice()
    .reverse()
    .find((n) => values(n)[metric] != null);
  return `<div style="--tone:${tones[metric]}"><header><h1>からだ</h1><small>筋トレログ</small></header>
 ${activityLink(monday, 0, '今週の運動')}<div class="row"><b>今日　${md(0)}</b></div>
 <div class="metrics">${labels.map((l, k) => `<button onclick="focusMetric(${k})" aria-pressed="${metric === k}"><span>${l}</span><strong>${fmt(values(0)[k], k)}</strong>${units[k]}</button>`).join('')}</div>
 ${btn(values(0).some((v) => v != null) ? '今日の記録を編集' : '＋ 今日の記録をつける', 'editDay(0)', 'primary')}
 ${undoDay ? `<div class="row tag" role="status">${md(undoDay.n)} の記録を更新しました${btn('元に戻す', 'revertDay()')}</div>` : ''}
 <section class="box trend"><div class="row"><h2>${labels[metric]}の変化</h2><small>${first == null ? '' : md(first) + ' 時点　' + fmt(values(first)[metric]) + ' ' + units[metric]}</small></div>
 <div class="period">${[7, 28, 84].map((s, k) => `<button aria-pressed="${span === s}" onclick="chooseSpan(${s})">${['7日', '28日', '12週'][k]}</button>`).join('')}</div>
 <div class="row"><div><small>直近7日平均 ・ ${now.count}日分</small><br><strong>${fmt(now.v)}</strong> ${units[metric]}</div><div><small>前の7日間との差</small><br><b>${diff == null ? '—' : (diff > 0 ? '+' : '') + fmt(diff) + ' ' + (metric === 1 ? 'ポイント' : units[metric])}</b></div></div>
 <div id="chart">${chart()}</div>
 <small>${span === 84 ? '7日ごとの平均を表示。' : '日ごとの値を表示。'}未記録の日は平均から除きます。</small></section>
 <div class="row"><h2>日別の記録</h2>${btn('過去の日を入力', 'editDay(-1)')}</div><div class="box daylist"><div class="dayrow"><small>日付</small><small>体重 kg</small><small>体脂肪 %</small><small>歩数</small></div>${days
   .slice(-span)
   .reverse()
   .map(
     (n) =>
       `<button class="dayrow" onclick="editDay(${n})"><span>${md(n)}<small>${changes[n] ? '入力' : ''}</small></span>${values(
         n,
       )
         .map((v, k) => '<span>' + fmt(v, k) + '</span>')
         .join('')}</button>`,
   )
   .join('')}</div>
 <small>日付をタップして編集できます。歩数は手入力か連携で記録できます。</small></div>`;
}
function editDay(n) {
  if (page === 'home') span = [7, 28, 84][prefs.graph];
  const d = el('editor');
  d.innerHTML = `<form id="measurement"><div class="row"><h2>からだの記録</h2>${btn('閉じる', "el('editor').close()")}</div><label>日付<input type="date" id="datePick" min="${iso(-83)}" max="${iso(0)}" value="${iso(n)}" required onchange="loadDay()"></label><p class="muted">測れた項目だけでOKです。±で前回値を0.1ずつ調整できます。</p>${labels.map((l, k) => `<label class="measure">${l}<input id="m${k}" type="number" inputmode="${k === 2 ? 'numeric' : 'decimal'}" step="${k === 2 ? 1 : 0.1}" min="${k === 2 ? 0 : 0.1}" max="${[999, 100, 999999][k]}" placeholder="${['例 68.4', '例 19.7', '例 6200'][k]}" oninput="checkDay()"><small>${units[k]}</small></label>`).join('')}<div id="hint" class="muted"></div><button id="commit" class="primary">記録する</button></form>`;
  addControls();
  loadDay();
  el('measurement').onsubmit = (e) => {
    e.preventDefault();
    const n = dayIndex();
    if (n == null) return;
    const data = readDay();
    undoDay = { n, old: changes[n] };
    changes[n] = data;
    if (data[metric] == null && data.some((v) => v != null)) metric = data.findIndex((v) => v != null);
    if (-n >= span) span = n <= -28 ? 84 : 28;
    selected = groups().find((p) => p.n <= n && p.end >= n).end;
    d.close();
    go(page === 'recap' ? 'recap' : 'body');
  };
  d.showModal();
}
const dayIndex = () => days.find((n) => iso(n) === el('datePick').value);
const readDay = () => labels.map((_, k) => (el('m' + k).value === '' ? null : el('m' + k).valueAsNumber));
function loadDay() {
  const n = dayIndex();
  loadControls();
  labels.forEach((_, k) => (el('m' + k).value = changes[n]?.[k] ?? ''));
  checkDay();
}
function checkDay() {
  let n = dayIndex(),
    empty = readDay().every((v) => v == null),
    had = changes[n]?.some((v) => v != null);
  el('commit').disabled = n == null || (empty && !had);
  el('commit').textContent = empty && had ? 'この日の入力を消す' : had ? '変更を保存' : '記録する';
  el('hint').textContent = '過去84日間の記録を編集できます。';
}
function revertDay() {
  if (undoDay.old) changes[undoDay.n] = undoDay.old;
  else delete changes[undoDay.n];
  undoDay = null;
  render();
}
paths.splice(2, 0, 'M3 19H21M3 4V19M6 14L11 9L14 12L21 5');

let windowDays = 7,
  weekEnd = 0;
