function previousDay(k) {
  const prior = days
    .slice()
    .reverse()
    .filter((d) => d < dayIndex());
  return prior.find((d) => changes[d]?.[k] != null) ?? prior.find((d) => values(d)[k] != null);
}
function loadControls() {
  for (let k = 0; k < 2; k++) {
    const d = previousDay(k),
      b = el('copy' + k);
    b.hidden = d == null;
    b.textContent =
      d == null
        ? ''
        : (changes[d] ? '前回' : '見本') + ' ' + md(d) + '　' + fmt(values(d)[k], k) + units[k] + ' を使う';
  }
}
function bump(k, dir) {
  const input = el('m' + k),
    d = previousDay(k);
  if (!input.value && d == null) {
    input.focus();
    el('hint').textContent = '前回値がないので、最初の測定値を入力してください。';
    return;
  }
  const v = input.value ? input.valueAsNumber : values(d)[k];
  input.value = Math.min(+input.max, Math.max(+input.min, Math.round(v * 10 + dir) / 10)).toFixed(1);
  checkDay();
}
function copyPrev(k) {
  const d = previousDay(k);
  if (d != null) {
    el('m' + k).value = fmt(values(d)[k], k);
    checkDay();
  }
}
function addControls() {
  for (let k = 0; k < 2; k++) {
    const input = el('m' + k),
      label = input.parentNode;
    const wrap = document.createElement('div');
    wrap.className = 'adjust';
    wrap.innerHTML = `<div class="row"><label for="m${k}">${labels[k]} (${units[k]})</label><button type="button" class="copy" id="copy${k}" onclick="copyPrev(${k})"></button></div><div class="step"><button type="button" aria-label="${labels[k]}を0.1減らす" onclick="bump(${k},-1)">−</button><span></span><button type="button" aria-label="${labels[k]}を0.1増やす" onclick="bump(${k},1)">＋</button></div>`;
    label.replaceWith(wrap);
    wrap.querySelector('span').replaceWith(input);
  }
}
function report(end, len) {
  const range = days.filter((d) => d <= end && d > end - len);
  const sessions = [...earlier, ...logs]
    .map((l) => ({ ...l, d: dayNumber(l.date) }))
    .filter((l) => range.includes(l.d));
  const mass = [0, 1].map((k) => {
    const a = range.map((d) => values(d)[k]).filter((v) => v != null);
    return { count: a.length, v: a.length ? a.reduce((s, v) => s + v, 0) / a.length : null };
  });
  return {
    range,
    sessions,
    mass,
    days: new Set(sessions.map((l) => l.d)).size,
    best: moves.map((_, i) => {
      const a = sessions.filter((l) => l.i === i);
      return a.length ? Math.max(...a.map((l) => l.v)) : null;
    }),
  };
}
function difference(a, b, u, prec = 0) {
  if (a == null || b == null) return '比較なし';
  const n = Number((a - b).toFixed(prec));
  return n === 0 ? '変化なし' : (n > 0 ? '+' : '−') + Math.abs(n).toFixed(prec) + u;
}
function periodLabel(r) {
  return md(r.range[0]) + '〜' + md(r.range.at(-1));
}
function weekly() {
  const list = Array.from({ length: 8 }, (_, j) => report((j - 7) * 7, 7)),
    idx = weekEnd / 7 + 7,
    current = list[idx];
  const rows = ['セット数', '体重', '体脂肪率']
    .map((name, k) => {
      const series = list.map((r) => (k === 0 ? r.sessions.length : r.mass[k - 1].v)),
        valid = series.filter((v) => v != null),
        low = k ? Math.min(...valid) : 0,
        high = Math.max(...valid),
        col = ['#176c60', '#4274ab', '#bd6138'][k];
      const x = (j) => 18 + j * 36,
        y = (v) => (high === low ? 30 : 50 - (40 * (v - low)) / (high - low));
      const shapes = series
        .map((v, j) => {
          if (v == null) return '';
          if (!k)
            return `<rect x="${x(j) - 9}" y="${y(v)}" width="18" height="${Math.max(1, 52 - y(v))}" rx="3" fill="${col}" opacity="${j === idx ? 1 : 0.52}"/>`;
          return (
            (series[j - 1] == null
              ? ''
              : `<path d="M${x(j - 1)} ${y(series[j - 1])}L${x(j)} ${y(v)}" stroke="${col}" stroke-width="2.3"/>`) +
            `<circle cx="${x(j)}" cy="${y(v)}" r="${j === idx ? 5 : 3.2}" fill="${col}" stroke="white"/>`
          );
        })
        .join('');
      return `<div class="strip"><div class="row"><b style="color:${col}">${name}${k ? '平均' : ''}</b><b>${series[idx] == null ? '未記録' : k ? fmt(series[idx], k - 1) + ' ' + units[k - 1] : series[idx] + ' セット'}</b></div><svg viewBox="0 0 288 58" aria-label="${name}の週別推移"><rect x="${x(idx) - 14}" y="0" width="28" height="58" rx="6" fill="#e5f0eb"/><path d="M0 52H288" stroke="#dce6e3"/>${shapes}${list.map((_, j) => `<rect x="${j * 36}" width="36" height="58" fill="transparent" onclick="selectWeek(${(j - 7) * 7})"/>`).join('')}</svg></div>`;
    })
    .join('');
  return `<div class="row readout"><button aria-label="前の週" onclick="selectWeek(${weekEnd - 7})" ${idx === 0 ? 'disabled' : ''}>‹</button><b>${periodLabel(current)}</b><button aria-label="次の週" onclick="selectWeek(${weekEnd + 7})" ${idx === 7 ? 'disabled' : ''}>›</button></div>${rows}<div class="row"><small>${md(-55)}〜</small><small>直近7日</small></div>`;
}
function selectWeek(n) {
  weekEnd = n;
  el('weekPlot').innerHTML = weekly();
}
function recap() {
  const a = report(0, windowDays),
    b = report(-windowDays, windowDays),
    active = moves.map((_, i) => i).filter((i) => a.best[i] != null || b.best[i] != null);
  const gains = active.filter((i) => b.best[i] != null && a.best[i] > b.best[i]),
    common = active.filter((i) => a.best[i] != null && b.best[i] != null);
  const table = active
    .map(
      (i) =>
        `<div class="lift"><div><b>${moves[i][0]}</b><small>${moves[i][2]}${moves[i][3].includes('左右') ? ' ・ 片側' : ''}</small></div><div><b>${b.best[i] ?? '—'} → ${a.best[i] ?? '—'} ${unit(i)}</b><small>${difference(a.best[i], b.best[i], unit(i))}</small></div></div>`,
    )
    .join('');
  return `<header><h1>振り返り</h1></header>
 <button class="coachlink" onclick="openTrainer()">AIトレーナー<span>週報・相談　›</span></button><div class="period recapTabs">${[7, 28].map((n) => `<button aria-pressed="${windowDays === n}" onclick="windowDays=${n};render()">直近${n}日</button>`).join('')}</div>
 <div class="row ranges"><b>${periodLabel(a)}</b><small>比較　${periodLabel(b)}</small></div>
 <section class="score"><div class="row"><span>筋トレ　${a.days}日間</span><span>前の${windowDays}日間と比較</span></div>
 <div class="row"><div><strong>${a.sessions.length}</strong> セット</div><b>${difference(a.sessions.length, b.sessions.length, 'セット')}</b></div>
 <div class="summaryText">${common.length ? `<b>${common.length}種目中${gains.length}種目</b>で前の期間のベストを更新。` : a.sessions.length ? '同じ種目の記録が両期間にそろうと比較できます。' : 'この期間の筋トレ記録はありません。'}</div></section>
 ${undoDay ? `<div class="row tag">記録を更新しました${btn('元に戻す', 'revertDay()')}</div>` : ''}<div class="stats reviewnums">${a.mass.map(({ v, count }, k) => `<button class="box" onclick="span=windowDays;focusMetric(${k})"><span>${labels[k]}平均　›</span><strong>${fmt(v, k)} <small>${units[k]}</small></strong><b>${difference(v, b.mass[k].v, k ? 'ポイント' : ' kg', 1)}</b><small>今回${count}日・前回${b.mass[k].count}日</small></button>`).join('')}</div>
 <div class="row controls">${btn('体重・体脂肪率を入力', 'editDay(0)')}${btn('筋トレへ ›', "go('home')")}</div>
 ${activityLink(monday, 0, '今週の運動')}<section class="box best"><div class="row"><h2>種目ごとのベスト</h2><button class="light" onclick="document.getElementById('weekPlot').scrollIntoView({block:'center'})">8週間の推移 ↓</button></div><small>1セットの最高値　前の期間 → 今回</small>${table || '<p>記録した種目がここに並びます。</p>'}</section>
 <section class="box"><h2>8週間の推移</h2><small>グラフを押すと、同じ週の3項目が確認できます。</small><div id="weekPlot">${weekly()}</div><small>各グラフは別の目盛りです。体重・体脂肪率は測った日だけで平均を計算します。</small></section>
 ${btn('今日の記録を確認・修正する ›', "go('history')", 'soft')}<p class="muted">記録がある日だけを平均に含めています。</p>`;
}
