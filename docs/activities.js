const activities = ['ストレッチ', '有酸素', '仕事で動いた日'],
  kinds = [
    ['全身', '肩・背中', '腰まわり', '脚', 'その他'],
    ['仕事中の早歩き', '早歩き・散歩', '自転車', 'その他'],
    ['仕事で動いた日'],
  ];
const targets = [10, 10],
  entries = [];
let weekOffset = 0,
  serial = 0,
  notice = '',
  previousEntry = null;
function activeEntries() {
  return entries;
}
function weekStart() {
  return monday - 7 * weekOffset;
}
function within(start, end) {
  return activeEntries().filter((e) => e.day >= start && e.day <= end);
}
function minutes(k, start, end) {
  return within(start, end)
    .filter((e) => e.k === k)
    .reduce((s, e) => s + e.m, 0);
}
function workDays(start, end) {
  return new Set(
    within(start, end)
      .filter((e) => e.k === 2 || (e.k === 1 && e.t === 0))
      .map((e) => e.day),
  ).size;
}
function activityLink(start, end, label) {
  return `<button class="alink" onclick="openActive(${Math.max(0, Math.floor((monday - end + 6) / 7))})"><span>${label}　›</span><small>ストレッチ ${minutes(0, start, end)}分　有酸素 ${minutes(1, start, end)}分</small></button>`;
}
function openActive(w = 0) {
  weekOffset = w;
  notice = '';
  previousEntry = null;
  go('activity');
}
function changeWeek(v) {
  openActive(weekOffset + v);
}
function activityCard(k) {
  const d = weekStart(),
    m = minutes(k, d, d + 6),
    target = targets[k],
    pct = target ? Math.floor((100 * m) / target) : 0;
  return `<section class="box activityCard a${k}"><div class="row"><h2>${activities[k]}</h2><b>${!target ? '目標なし' : m >= target ? '達成　' + pct + '%' : pct + '%'}</b></div>
 <div class="row"><div><strong>${m}</strong> 分 ${target ? '<small> / ' + target + '分</small>' : ''}</div>${btn('＋ 記録する', 'entryForm(' + k + ')', 'addAct')}</div>
 ${target ? `<div class="meter" role="progressbar" aria-label="${activities[k]}の週目標" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, pct)}"><i style="width:${Math.min(100, pct)}%"></i></div>` : ''}
 ${!weekOffset ? `<div class="fast">${(k ? [3, 5, 10] : [1, 3, 5]).map((m) => btn('＋' + m + '分', 'fastEntry(' + k + ',' + m + ')')).join('')}</div><small>${k ? '今日の仕事中の早歩きを追加' : '今日の全身ストレッチを追加'}</small>` : ''}</section>`;
}
function activityPage() {
  const d = weekStart(),
    list = within(d, d + 6).sort((a, b) => b.day - a.day || b.id - a.id);
  const marked = within(0, 0).some((e) => e.k === 2 || (e.k === 1 && e.t === 0));
  return `<header><h1>運動の記録</h1></header>
 <div class="wk row"><button aria-label="前の週" onclick="changeWeek(1)" ${weekOffset >= 10 ? 'disabled' : ''}>‹</button><div class="center"><b>${weekOffset === 0 ? '今週' : weekOffset === 1 ? '先週' : weekOffset + '週前'}　${md(d)}〜${md(d + 6)}</b><br><small>月曜〜日曜</small></div><button aria-label="次の週" onclick="changeWeek(-1)" ${weekOffset === 0 ? 'disabled' : ''}>›</button></div>
 <div class="row"><small>${weekOffset ? '現在の目標で比較' : 'できた分だけ、1分から'}</small>${btn('週の目標を変更 ›', 'goalForm()')}</div>
 ${notice ? `<div class="row actNotice" role="status"><span>${notice}</span>${previousEntry ? btn('元に戻す', 'undoEntry()') : ''}</div>` : ''}
 ${btn('ストレッチを始める　<span>朝・仕事の合間・寝る前 ›</span>', 'openStretch()', 'launch')}${activityCard(0)}${activityCard(1)}
 <section class="box workCard"><div class="row"><h2>仕事で動いた日</h2><b>${workDays(d, d + 6)} 日</b></div>
 <p class="muted">時間が分からない日は、動いたことだけ残せます。有酸素の分数には加えません。</p>
 ${weekOffset ? btn('日付を選んで記録', 'entryForm(2)', 'soft') : marked ? '<div class="tag">✓ 今日は記録済み</div>' : btn('今日は仕事で動いた', 'fastEntry(2,0)', 'soft')}</section>
 <details><summary>有酸素に入れる時間の目安</summary><p>走る必要はありません。たとえば、会話はできても歌い続けるのは難しいくらいの早歩き。仕事中も、そのくらいのペースで動いた時間だけを記録します。</p><small>勤務時間や歩数は自動で分数に換算しません。ストレッチは別集計です。 <a href="https://www.cdc.gov/physical-activity-basics/measuring/index.html" target="_blank" rel="noopener">運動の強さの目安（CDC）</a></small></details>
 <section class="box"><h2>日別の記録</h2>
 ${Array.from({ length: 7 }, (_, j) => d + j)
   .filter((n) => n <= 0)
   .reverse()
   .map((n) => {
     const rows = list.filter((e) => e.day === n);
     return `<div class="dayAct"><b>${md(n)}（${'日月火水木金土'[dateOf(n).getDay()]}）</b>${rows.length ? rows.map((e) => `<button onclick="entryForm(${e.k},${e.id})"><span>${e.k === 0 ? 'ストレッチ・' : ''}${kinds[e.k][e.t]}</span><b>${e.m ? e.m + '分' : ''} ›</b></button>`).join('') : '<small>　記録なし</small>'}</div>`;
   })
   .join('')}<small>記録を押すと修正・削除できます。</small></section>
 ${weekOffset ? btn('今週に戻る', 'openActive()', 'soft') : ''}<small></small>`;
}
function fastEntry(k, m) {
  if (m && minutes(0, 0, 0) + minutes(1, 0, 0) + m > 1440) {
    notice = '1日の合計が24時間を超えています。';
    previousEntry = null;
    render();
    return;
  }
  saveActivity({ id: ++serial, k, t: 0, m, day: 0 });
}
function saveActivity(e, remove = false) {
  const index = entries.findIndex((a) => a.id === e.id),
    old = index < 0 ? null : entries[index];
  if (
    e.k === 2 &&
    !remove &&
    activeEntries().some((a) => a.id !== e.id && a.day === e.day && (a.k === 2 || (a.k === 1 && a.t === 0)))
  ) {
    el('actErr').textContent = 'この日はすでに仕事の記録があります。';
    return;
  }
  if (index >= 0) entries.splice(index, 1);
  if (!remove) entries.push(e);
  weekOffset = Math.max(0, Math.floor((monday + 6 - e.day) / 7));
  previousEntry = { old, id: e.id };
  notice =
    md(e.day) +
    ' ' +
    (e.k === 2 ? '仕事の記録' : activities[e.k] + ' ' + e.m + '分') +
    (remove ? 'を削除' : 'を保存');
  el('editor').close();
  go('activity');
}
function undoEntry() {
  const { id, old } = previousEntry,
    j = entries.findIndex((e) => e.id === id);
  if (j !== -1) entries.splice(j, 1);
  if (old) entries.push(old);
  previousEntry = null;
  notice = '元に戻しました';
  render();
}
function entryForm(k, id) {
  const e = entries.find((a) => a.id === id) || {
    k,
    t: 0,
    day: Math.min(weekStart() + 6, 0),
    m: k === 0 ? 3 : 5,
  };
  const d = el('editor');
  d.innerHTML = `<form id="activityEdit"><div class="row"><h2>${activities[k]}</h2>${btn('閉じる', "el('editor').close()")}</div><label>日付<input required type="date" id="actDate" min="${iso(monday - 70)}" max="${iso(0)}" value="${iso(e.day)}"></label>
 ${
   k !== 2
     ? `<label>内容<select id="actKind">${kinds[k].map((s, i) => `<option value="${i}" ${i === e.t ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
 <label>時間（分）<input type="number" min="1" max="1440" step="1" required id="duration" inputmode="numeric" value="${e.m}"></label>
 <div class="fast">${(k ? [3, 5, 10, 15] : [1, 3, 5, 10]).map((v) => btn(v + '分', "el('duration').value=" + v)).join('')}</div>`
     : ''
 }
 <p class="muted">${k === 1 ? '仕事中も、少し息が弾む早歩きの時間だけでOKです。' : k === 0 ? '筋トレの順番に関係なく記録できます。' : '有酸素の時間には含めません。'}</p><div role="alert" id="actErr"></div><button class="primary">${id ? '変更を保存' : '記録する'}</button>${id ? btn('この記録を削除', 'deleteAct(' + id + ')') : ''}</form>`;
  el('activityEdit').onsubmit = (ev) => {
    ev.preventDefault();
    const day = days.find((n) => iso(n) === el('actDate').value);
    if (day == null) return;
    const m = k === 2 ? 0 : +el('duration').value;
    if (
      m +
        activeEntries()
          .filter((a) => a.day === day && a.id !== id)
          .reduce((s, a) => s + a.m, 0) >
      1440
    ) {
      el('actErr').textContent = '1日の合計が24時間を超えています。';
      return;
    }
    saveActivity({ id: id || ++serial, key: e.key, k, t: k === 2 ? 0 : +el('actKind').value, m, day });
  };
  d.showModal();
}
function deleteAct(id) {
  saveActivity(
    entries.find((e) => e.id === id),
    true,
  );
}
function goalForm() {
  const d = el('editor');
  d.innerHTML = `<form id="goalsEdit"><div class="row"><h2>週の目標</h2>${btn('閉じる', "el('editor').close()")}</div>
 <p class="muted">どちらも0分で目標をオフにできます。</p>
 ${targets.map((v, k) => `<label>${activities[k]}（分 / 週）<input type="number" min="0" max="10080" inputmode="numeric" required id="goal${k}" value="${v}"></label><div class="fast">${[0, 5, 10, 15].map((n) => btn(n ? n + '分' : 'オフ', "el('goal" + k + "').value=" + n)).join('')}</div>`).join('')}
 <p class="muted">過去の週も変更後の目標で表示します。記録は残ります。</p><button class="primary">目標を保存</button></form>`;
  el('goalsEdit').onsubmit = (ev) => {
    ev.preventDefault();
    targets.forEach((_, k) => (targets[k] = +el('goal' + k).value));
    notice = '週の目標を更新しました';
    previousEntry = null;
    d.close();
    render();
  };
  d.showModal();
}
