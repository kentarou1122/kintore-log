function render() {
  cancelAnimationFrame(animFrame);
  el('storage').append(guide);
  stage.insertBefore(model, el('cue'));
  const i = curr(),
    [name, part, weight, rep, count, old] = moves[i],
    n = sets(i).length,
    last = logs.at(-1),
    completed = total(),
    left = rep.includes('左右') ? '左右それぞれ' : '',
    title = {
      library: 'やり方',
      settings: '設定',
      stretch: 'ストレッチ',
      playing: 'ストレッチ中',
      completed: '完了',
      activity: '運動の記録',
      trainer: 'AIトレーナー',
      recap: '振り返り',
      body: 'からだ',
      home: '今日',
      menu: 'メニュー',
      history: '記録',
      train: '筋トレ',
      done: '種目完了',
    }[page];
  let html = `<header>${['train', 'done'].includes(page) ? btn('‹ 今日に戻る', "go('home')", 'back') : '<h1>' + title + '</h1>'}<small>筋トレログ</small></header>`;
  const action = btn(n ? '続きから再開　→' : 'この種目を始める　→', 'start()', 'primary');
  if (page === 'library') html = libPage();
  else if (page === 'settings') html = settingsView();
  else if (['stretch', 'playing', 'completed'].includes(page)) html = stretchView();
  else if (page === 'activity') html = activityPage();
  else if (page === 'trainer') html = trainerPage();
  else if (page === 'recap') html = recap();
  else if (page === 'body') html = bodyPage();
  else if (!title) html = foodPage();
  else if (page === 'home') {
    html = `<section class="box hero"><div class="${i === 0 ? 'info' : 'plain'}"><div class="tag">${n ? '途中の種目' : '次の種目'}　/　${part}</div><h2>${i === 0 ? 'ゴブレット<br>スクワット' : name}</h2><p>${weight}<br>${rep} × ${count}セット</p></div>${action}<div class="row"><b>${n ? '残り' + (count - n) + 'セット' : '1種目だけでもOK'}</b>${btn('順番を見る ›', "go('menu')")}${btn('後回し ↷', 'defer()')}</div></section>`;
    if (snapshot) html += `<div class="row">最後に移動しました${btn('元に戻す', 'restore()')}</div>`;
    html = dashboard(html, n > 0);
  } else if (page === 'train') {
    html += `<div class="tag">${part}　/　${weight}</div><h1>${name}</h1><div class="muted">目安　${rep} × ${count}セット</div><details id="form"><summary>動く図でやり方を確認</summary>${guidePanel(i)}</details><section class="box"><div class="row"><b>セット ${n + 1} / ${count}</b><small>${n ? '直前のセット' : '初期値'}　${n ? sets(i).at(-1).v : val}${unit(i)}</small></div>${track(n, count)}<div class="center muted">${left}</div><div class="counter">${btn('−', 'change(-1)')}<div><strong id="num">${val}</strong> ${unit(i)}</div>${btn('＋', 'change(1)')}</div>${btn(n + 1 === count ? '記録して種目を完了' : 'このセットを記録', 'save()', 'primary')}<div class="center">${btn('ここで中断する', "go('home')")}</div></section>`;
    if (n)
      html += `<div class="box"><b>記録済み</b>${sets(i)
        .map((l) => `<div class="row line">✓　セット ${l.n}<b>${l.v}${unit(i)}</b></div>`)
        .join('')}${last.i === i ? btn('直前の記録を取り消す', 'undo()') : ''}</div>`;
  } else if (page === 'done') {
    html += `<div class="box done"><div class="tag">✓　${moves[last.i][0]}</div><strong>${last.n}セット完了</strong><p>${logs
      .filter((l) => l.round === last.round && l.i === last.i)
      .map((l) => l.v + unit(l.i))
      .join(
        '　',
      )}</p>${btn('今日はここまで', "go('home')", 'primary')}${btn('最後のセットを修正', 'undo()')}</div><div class="box"><small>次の種目</small><h2>${name}</h2>${action}</div>`;
  } else if (page === 'menu') {
    html +=
      btn('‹ 今日に戻る', "go('home')", 'back') +
      `<div class="muted">残り${queue.length}種目。後回しにした種目は最後に移ります。</div><section class="box">${queue.map((k, j) => `<div class="row line"><div><small>${j + 1}　${moves[k][1]}　${sets(k).length}/${moves[k][4]}セット</small><br><b>${moves[k][0]}</b></div><div class="menuAction">${btn('やり方', 'openLib(' + k + ')')}${j ? '' : btn('開始', 'start()')}</div></div>`).join('')}</section>`;
  } else {
    html += `<section class="box"><h2>今日の筋トレ　${currentLogs().length}セット</h2>${
      currentLogs().length
        ? [...currentLogs()]
            .reverse()
            .map(
              (l) => `<div class="line"><b>${moves[l.i][0]}</b><br>セット ${l.n}　${l.v}${unit(l.i)}</div>`,
            )
            .join('') + btn('直前の記録を取り消す', 'undo()')
        : '記録したセットがここに並びます。'
    }</section>`;
  }
  if (page === 'menu')
    html += directory() + btn('ほかの種目を記録・管理する ›', "openDetails('workout')", 'soft');
  if (page === 'history') html += btn('過去の日付・種目・記録の編集 ›', "openDetails('history')", 'soft');
  if (page === 'history')
    html +=
      '<section class="box"><h2>からだ</h2>' +
      labels
        .map((l, k) =>
          btn(l + '　' + fmt(values(0)[k], k) + ' ' + units[k] + '　›', 'focusMetric(' + k + ')', 'soft'),
        )
        .join('') +
      '</section>';
  if (page === 'history')
    html +=
      activityLink(0, 0, '今日の運動') +
      (suspendedFood
        ? btn('入力中の食事に戻る', 'openMeal()', 'soft')
        : meals.length
          ? listMeals()
          : btn('食事を記録する', 'openMeal()', 'soft'));
  screenEl.innerHTML = html + '<footer><span id="storageState"></span></footer>';
  if (page === 'home' && i === 0) {
    document.querySelector('.hero').prepend(model);
    stopAt(0.4);
  }
  if (page === 'library') mountLift(libraryIndex);
  if (el('form')) {
    const form = el('form');
    form.ontoggle = () => {
      if (!form.isConnected) return;
      if (form.open) mountLift(i);
      else {
        cancelAnimationFrame(animFrame);
        run = false;
      }
    };
  }
  el('bar').innerHTML = navBar();
  persist();
  syncLabel();
  document.body.classList.toggle('inSession', page === 'playing');
  animateRoutine();
}
boot().catch((e) => {
  console.error(e);
  el('screen').textContent = '記録を開けません。ブラウザの保存設定をご確認ください。';
});
