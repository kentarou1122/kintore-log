const prefs = { lead: 0, course: 1, rounds: 2, graph: 1, quick: 0 };
const optionBook = {
  lead: ['今日の先頭に表示', ['筋トレ', 'ストレッチ'], '筋トレの途中では、再開ボタンを優先します。'],
  course: [
    'よく使うコース',
    routines.map((r) => r.name + ' ・ ' + r.steps.length + '分'),
    'ストレッチを開いたときに選択しておくコースです。',
  ],
  rounds: [
    '筋トレの週目標',
    ['目標なし', '週1周', '週2周', '週3周'],
    '10種目で1周です。間が空いても、次の種目から再開できます。',
  ],
  graph: ['グラフの初期表示', ['7日', '28日', '12週'], '「からだ」を開いたときに表示する期間です。'],
  quick: ['食事の記録ペース', modes, '毎食の入力は不要です。通知は送りません。'],
};
const symbols = {
  lead: 'M3 3H21V21H3ZM3 10H21M11 10V21',
  rounds: 'M4 10A8 8 0 0 1 18 6L21 9M21 4V9H16M20 14A8 8 0 0 1 6 18L3 15M3 20V15H8',
  course: 'M10 4A2 2 0 1 0 14 4A2 2 0 1 0 10 4M3 7L12 11L21 7M12 11V15M6 22L12 15L18 22',
  quick: paths[1],
  graph: paths[2],
  sets: paths[3],
  goal: 'M12 3A9 9 0 1 0 12.01 3M12 7A5 5 0 1 0 12.01 7M12 12L21 3',
  view: 'M2 12Q12 -2 22 12Q12 26 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12',
  coach: 'M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5Z',
  body: 'M5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19V5Q3 3 5 3ZM7 8Q12 4 17 8L15 12H9ZM12 12L14 8',
  work: 'M4 7H20V20H4ZM9 7V4H15V7M4 12H20M12 11V14',
  info: 'M12 3A9 9 0 1 0 12.01 3M12 10V17M12 7V7.2',
};
function smallIcon(key) {
  return `<svg class="sIcon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${symbols[key]}"/></svg>`;
}
function pickPref(key) {
  const [label, items, desc] = optionBook[key],
    current = key === 'quick' ? mode : prefs[key],
    d = el('editor');
  d.innerHTML = `<div class="row"><h2>${label}</h2>${btn('閉じる', "el('editor').close()")}</div><p class="muted">${desc}</p>${items.map((item, i) => `<button class="opt" aria-pressed="${i === current}" onclick="choosePref('${key}',${i})">${item}<span>${i === current ? '✓' : ''}</span></button>`).join('')}`;
  d.showModal();
}
function choosePref(key, i) {
  if (key === 'quick') mode = i;
  else prefs[key] = i;
  if (key === 'graph') {
    span = [7, 28, 84][i];
    selected = 0;
  }
  if (key === 'course') course = i;
  el('editor').close();
  render();
}
function settingRow(key, label, value, act) {
  const pref = optionBook[key];
  return `<button class="settingRow" onclick="${act || "pickPref('" + key + "')"}">${smallIcon(key)}<span>${label || pref[0]}</span><span class="chosen">${value ?? pref[1][key === 'quick' ? mode : prefs[key]]}</span><span aria-hidden="true">›</span></button>`;
}
function settingsView() {
  return `<header><h1>設定</h1>${btn('今日を見る　›', "go('home')", 'toToday')}</header>
 <div class="settingNote">設定はその場で反映され、この端末に保存されます。</div>
 <h2 class="groupLabel">ホームと記録</h2><section class="settingsGroup">
 ${settingRow('lead')}${settingRow('quick')}${settingRow('sets', '食事の定型セット', suspendedFood ? '入力を再開' : presets.length + ' / 10 個', "suspendedFood?openMeal():go('manage')")}
 ${settingRow('graph')}</section>
 <h2 class="groupLabel">運動と目標</h2><section class="settingsGroup">
 ${settingRow('rounds')}${settingRow('course', 'ストレッチ')}
 ${settingRow('goal', '週の目標', targets.map((n, k) => (k ? '有酸素 ' : 'ストレッチ ') + (n ? n + '分' : 'オフ')).join('<br>'), 'goalForm()')}
 </section>
 <h2 class="groupLabel">表示とデータ</h2>
 <section class="settingsGroup">
 ${settingRow('coach', 'AIの提案と変更履歴', actions.filter((a) => a.status === 'ok').length + '件採用中', "openTrainer('changes')")}
 </section>
 <h2 class="groupLabel">連携状況</h2>${connectPanel()}
 ${privacy()}`;
}
function homeShortcut(key, name, sub, act) {
  return `<button class="shortcut" onclick="${act}">${smallIcon(key)}<b>${name}</b><small>${sub}</small></button>`;
}
function dashboard(hero, partial) {
  const r = routines[prefs.course],
    stretchFirst = prefs.lead === 1 && !partial;
  const stretch = `<section class="stretchHome ${stretchFirst ? 'topCourse' : ''}">${smallIcon('course')}<div><b>ストレッチ</b><small>${r.name} ・ ${r.steps.length}分</small></div>${btn('コースを開く ›', 'openStretch()')}</section>`;
  const top = `<header><div><h1>今日</h1><small>${md(0)}（${'日月火水木金土'[anchor.getDay()]}）</small></div>${btn('今日の記録 ›', "go('history')", 'toToday')}</header>`;
  const quick = `<div class="quickGrid">${homeShortcut('quick', '食事', suspendedFood ? '入力を再開' : meals.length ? meals.length + '件' : '写真・セット', 'openMeal()')}${homeShortcut('body', 'からだ', '体重・歩数', 'editDay(0)')}${homeShortcut('work', '運動', '仕事・有酸素', 'openActive()')}${homeShortcut('coach', 'AI相談', '週報・相談', "openTrainer('chat')")}</div>`;
  const sum = logs.filter((l) => l.last && dayNumber(l.date) >= monday).length,
    goal = prefs.rounds * 10;
  const bar = (l, num, goal, u, fn) =>
    `<button class="weekline" onclick="${fn}"><div class="row"><b>${l}</b><span>${num}${goal ? ' / ' + goal : ''}${u}　›</span></div>${goal ? '<div class="miniBar"><i style="width:' + Math.min(100, (100 * num) / goal) + '%"></i></div>' : ''}</button>`;
  const week = `<section class="box weeklyHome"><div class="row"><h2>今週の記録</h2>${btn('目標を変更 ›', "go('settings')")}</div>
 ${bar('筋トレ' + (prefs.rounds ? ' ・ 目標' + prefs.rounds + '周' : ''), sum, goal, '種目', "go('menu')")}
 ${[0, 1].map((k) => bar(activities[k], minutes(k, monday, 0), targets[k], '分', 'openActive()')).join('')}
 <div class="row"><small>仕事で動いた日　${workDays(monday, 0)}日</small><small>入力した分のみ</small></div></section>`;
  return (
    top +
    (stretchFirst ? stretch : '') +
    hero +
    quick +
    (stretchFirst ? '' : stretch) +
    week +
    btn('週報を見る　›', "openTrainer('weekly')", 'soft')
  );
}
function switchNav(p) {
  if (foodEditor()) {
    if (p === 'food') return;
    if (page === 'waiting') analysisRequest++;
    suspendedFood = page === 'waiting' ? 'preview' : page;
  }
  if (p === 'food') {
    openMeal();
    return;
  }
  if (!suspendedFood) resetMeal();
  if (p === 'body') {
    span = [7, 28, 84][prefs.graph];
    selected = 0;
  }
  if (p === 'recap') weekEnd = 0;
  go(p);
}
function navBar() {
  const active =
    {
      library: 'home',
      menu: 'home',
      train: 'home',
      done: 'home',
      history: 'home',
      trainer: 'recap',
      stretch: 'body',
      activity: 'body',
      completed: 'body',
    }[page] || (['home', 'body', 'recap', 'settings'].includes(page) ? page : 'food');
  const list = [
    ['home', '今日', paths[0]],
    ['food', '食事', paths[1]],
    ['body', 'からだ', symbols.body],
    ['recap', '振り返り', paths[2]],
    [
      'settings',
      '設定',
      'M4 6H9M13 6H20M4 12H14M18 12H20M4 18H6M10 18H20M9 4H13V8H9ZM14 10H18V14H14ZM6 16H10V20H6Z',
    ],
  ];
  return list
    .map(
      ([p, l, path]) =>
        `<button class="${p === active ? 'on' : ''}" ${p === active ? 'aria-current="page"' : ''} onclick="switchNav('${p}')"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>${l}</button>`,
    )
    .join('');
}
