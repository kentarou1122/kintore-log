const meals = [],
  modes = ['気が向いたとき', '1日1食を目安に', 'メモを優先'];
let mode = 0,
  photo = '',
  draft = [],
  note = '',
  editing = -1,
  origin = '',
  message = '',
  timer;
const safe = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const clone = (x) => JSON.parse(JSON.stringify(x));
function totals(items) {
  return [2, 3, 4, 5].map((k) => Math.round(items.reduce((s, a) => s + Number(a[k]), 0) * 10) / 10);
}
function sums() {
  return totals(meals.flatMap((m) => m.items));
}
function summary(a) {
  return `<div class="row"><strong style="font-size:25px">${Math.round(a[0])} <small>kcal</small></strong><small>概算</small></div><div class="nut">${['たんぱく質', '脂質', '炭水化物'].map((s, k) => `<div><small>${s}</small><br><b>${a[k + 1]} g</b></div>`).join('')}</div>`;
}
function release() {
  if (photo) URL.revokeObjectURL(photo);
  photo = '';
}
const presets = [];
const mealIdeas = ['朝ご飯セット', 'お弁当セット', 'ラーメンセット', '晩酌セット'];
function newMealSet(i) {
  editPreset();
  presetName = mealIdeas[i];
  el('setname').value = presetName;
  el('items').querySelector('input').focus();
}
let presetIndex = -1,
  presetName = '',
  quickMeal = null;
function setPanel() {
  return `<section class="box shortcuts"><div class="row"><h2>定型セット</h2><small>${presets.length} / 10 個</small></div>
 ${presets.length ? '' : `<small>よく食べるセットの名前を選んで、中身を登録できます。</small><div class="tiles">${mealIdeas.map((name, i) => btn(name, 'newMealSet(' + i + ')', 'soft')).join('')}</div>`}
 <div class="tiles">${presets.map((p, k) => `<article><button class="setmain" onclick="quickLog(${k})"><b>${safe(p.name)}</b><small>${Math.round(totals(p.items)[0])} kcal　＋</small></button><button class="tune" onclick="usePreset(${k})">今日だけ調整</button></article>`).join('')}</div>
<div class="row">${presets.length < 10 ? btn('＋ セットを作る', 'editPreset()') : '<small>登録上限です</small>'}${btn('管理・編集 ›', "go('manage')")}</div><small>名前を押すと1回で記録。よく食べるものを最大10個まで登録できます。</small></section>`;
}
function quickLog(k) {
  resetMeal();
  const p = presets[k];
  quickMeal = { items: clone(p.items), note: p.note || '', origin: '定型セット', set: p.name };
  meals.unshift(quickMeal);
  message = safe(p.name) + 'を記録しました';
  go('food');
}
function cancelLog() {
  const i = meals.indexOf(quickMeal);
  if (i >= 0) meals.splice(i, 1);
  resetMeal();
  message = '記録を取り消しました';
  go('food');
}
function usePreset(k) {
  resetMeal();
  let p = presets[k];
  draft = clone(p.items);
  note = p.note || '';
  presetName = p.name;
  origin = '定型セット';
  go('review');
}
function editPreset(k = -1, m = -1) {
  if (suspendedFood) {
    openMeal();
    return;
  }
  if (k < 0 && presets.length >= 10) return;
  resetMeal();
  presetIndex = k;
  const p = k >= 0 ? presets[k] : meals[m];
  presetName = p?.name || p?.set || '';
  draft = clone(p?.items || []);
  note = p?.note || '';
  go('preset');
  if (!draft.length) addItem();
  el('setname').focus();
  scrollTo(0, 0);
}
function storePreset() {
  if (draft.length > 30) {
    alert('1セットは30品以内で作成してください');
    return;
  }
  if (!draft.length || (!presets[presetIndex] && presets.length >= 10)) return;
  const p = { name: presetName.trim(), items: clone(draft), note: note.trim() };
  const proposed = presets.slice();
  proposed[presetIndex < 0 ? proposed.length : presetIndex] = p;
  if (JSON.stringify(proposed).length > 30000) {
    alert('セットが大きすぎます。品目や名前を短くしてください。');
    return;
  }
  if (presetIndex < 0) presets.push(p);
  else presets[presetIndex] = p;
  resetMeal();
  message = '定型セットを保存しました';
  go('food');
}
function manageSets() {
  return (
    btn('‹ 食事に戻る', 'openMeal()', 'back') +
    `<h1>セットの管理</h1><p class="muted">内容を変えても、記録済みの食事は変わりません。</p>${presets.map((p, k) => `<section class="box"><h2>${safe(p.name)}</h2><small>${p.items.map((a) => safe(a[0]) + ' ' + a[1] + 'g').join('、')}</small><div class="row">${btn('編集', 'editPreset(' + k + ')', 'soft')}${btn('削除', 'deletePreset(' + k + ')')}</div></section>`).join('')}${presets.length < 10 ? btn('＋ セットを作る', 'editPreset()', 'primary') : ''}`
  );
}
function deletePreset(k) {
  if (confirm(presets[k].name + 'を削除しますか？ 記録済みの食事は残ります。')) {
    presets.splice(k, 1);
    render();
  }
}
function presetForm() {
  return `<form id="foodForm" onsubmit="event.preventDefault();storePreset()"><h1>${presetIndex < 0 ? 'セットを作る' : 'セットを編集'}</h1><p class="muted">セットの保存だけでは食事に加算されません。</p><label>セット名<input id="setname" required maxlength="24" pattern=".*\\S.*" placeholder="例　いつもの昼食" value="${safe(presetName)}" oninput="presetName=this.value"></label><div id="sum" class="box">${summary(totals(draft))}</div><div id="items">${draft.map(itemRow).join('')}</div>${btn('＋ 品目を追加', 'addItem()', 'soft')}${memoField()}<button class="primary" id="confirmFood" ${draft.length ? '' : 'disabled'}>セットを保存</button></form>`;
}

let suspendedFood = '';
function foodEditor() {
  return ['review', 'preview', 'waiting', 'memo', 'preset'].includes(page);
}
function leaveFood() {
  if (
    (photo || note.trim() || draft.length || presetName) &&
    !confirm('入力中の食事内容を破棄して食事画面に戻りますか？')
  )
    return;
  resetMeal();
  go('food');
}
function resetMeal() {
  suspendedFood = '';
  quickMeal = null;
  presetName = '';
  presetIndex = -1;
  clearTimeout(timer);
  release();
  draft = [];
  note = '';
  editing = -1;
  origin = '';
  message = '';
}
function openMeal() {
  if (suspendedFood) {
    const next = suspendedFood;
    suspendedFood = '';
    go(next);
    return;
  }
  resetMeal();
  go('food');
}
function pick(file) {
  if (!file) return;
  let url = URL.createObjectURL(file),
    img = new Image();
  img.onload = () => {
    if (page !== 'food' && page !== 'preview') {
      URL.revokeObjectURL(url);
      return;
    }
    release();
    photo = url;
    origin = '写真';
    message = '';
    go('preview');
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    el('photoerr').textContent = '読み込めませんでした。別の画像を選んでください。';
  };
  img.src = url;
}
function reuse(k, edit = false) {
  if (suspendedFood) {
    openMeal();
    return;
  }
  resetMeal();
  const m = meals[k];
  presetName = m.set || '';
  note = m.note;
  draft = clone(m.items);
  origin = m.origin;
  editing = edit ? k : -1;
  go(draft.length ? 'review' : 'memo');
}
function saveFood() {
  if (page === 'memo' && !note.trim()) return;
  const m = {
    ...(editing >= 0 ? meals[editing] : {}),
    set: presetName,
    items: clone(draft),
    note: note.trim(),
    origin: origin || 'メモ',
  };
  if (editing < 0) meals.unshift(m);
  else meals[editing] = m;
  const msg = editing < 0 ? '✓ 食事を記録しました' : '✓ 記録を更新しました';
  resetMeal();
  message = msg;
  go('food');
}
function listMeals() {
  return `<section class="box"><h2>今日の食事　${meals.length}件</h2>${meals.some((m) => m.items.length) ? '<small>栄養を記録した分のみ</small>' + summary(sums()) : '<p class="muted">栄養の合計にメモは含みません。</p>'}${meals.map((m, k) => `<div class="line">${m.set ? '<div class="tag">' + safe(m.set) + '</div>' : ''}<b>${safe(m.items.map((a) => a[0]).join('、') || m.note)}</b>${m.items.length && m.note ? '<div>' + safe(m.note) + '</div>' : ''}<div class="row"><small>${m.items.length ? Math.round(totals(m.items)[0]) + ' kcal ・ ' + safe(m.origin) : 'メモのみ'}</small>${btn('編集', 'reuse(' + k + ',true)')}${btn('もう一度', 'reuse(' + k + ')')}</div>${btn('削除', 'deleteMeal(' + k + ')')}${m.items.length && presets.length < 10 ? btn('この食事からセットを作る', 'editPreset(-1,' + k + ')', 'soft') : ''}</div>`).join('')}</section>`;
}
function imageBlock() {
  return photo ? `<img class="dish" alt="選択した食事写真" src="${photo}">` : '';
}
function memoField() {
  return `<label class="muted">食べたもの・量のメモ${page === 'memo' ? '' : '（任意）'}<input id="note" maxlength="100" placeholder="例　おにぎりと卵" value="${safe(note)}" oninput="note=this.value;if(el('memoSave'))el('memoSave').disabled=!note.trim()"></label>`;
}
function foodPage() {
  const inputs = `<input hidden type="file" accept="image/*" capture="environment" id="cam" onchange="pick(this.files[0])"><input hidden type="file" accept="image/*" id="album" onchange="pick(this.files[0])"><small role="alert" id="photoerr"></small>`;
  const back = btn('‹ 食事に戻る', 'leaveFood()', 'back');
  const camera = `<section class="box camera"><div class="tag">写真から記録</div><h2>食事を一枚に収める</h2>${btn('<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h5l2-3h4l2 3h5v14H3Z"/><circle cx="12" cy="13" r="4"/></svg> 写真を撮る', "el('cam').click()", 'primary snap')}<div class="row">${btn('写真を選ぶ', "el('album').click()")}${btn('文字で解析 →', "go('preview')")}</div>${inputs}<small>解析時にGoogleへ送信します。写真はアプリには保存しません。</small></section>`;
  const quick = `<section class="box"><h2>写真なしで記録</h2>${btn('手入力で品目を追加', 'manualMeal()', 'soft')}${btn('ひとことメモ　＋', "go('memo')", mode === 2 ? 'primary' : 'soft')}${meals.length ? btn('前回と同じ食事を確認　›', 'reuse(0)', 'soft') : ''}</section>`;
  if (page === 'manage') return manageSets();
  if (page === 'preset') return back + presetForm();
  if (page === 'food')
    return `<header><h1>食事</h1><small>筋トレログ</small></header>${message ? '<div class="notice row" role="status">' + message + (quickMeal ? btn('取り消す', 'cancelLog()') : '') + '</div>' : ''}<details class="pace"><summary>${modes[mode]}　<small>設定</small></summary>${modes.map((m, k) => btn((k === mode ? '✓ ' : '') + m, 'mode=' + k + ';render()', 'soft')).join('')}</details><p class="muted">${['毎食そろえなくて大丈夫。通知はありません。', meals.length ? '今日の1食を記録しました。ここまででOKです。' : '朝・昼・夜のどれか1食だけでOKです。', '写真なしで、食べたものだけ残せます。'][mode]}</p>${mode === 2 ? quick : ''}${setPanel()}${camera}${mode === 2 ? '' : quick}${meals.length ? listMeals() : ''}`;
  if (page === 'memo')
    return (
      back +
      `<h1>ひとことメモ</h1><section class="box">${memoField()}<p class="muted">カロリーや栄養の入力は不要です。</p><button class="primary" id="memoSave" onclick="saveFood()" ${note.trim() ? '' : 'disabled'}>メモを記録</button></section>`
    );
  if (page === 'preview' || page === 'waiting')
    return (
      back +
      `<h1>${page === 'preview' ? '食事を確認' : '食事を解析中'}</h1><section class="box">${imageBlock()}${page === 'preview' ? `<div class="row"><small>${photo ? '選択した写真' : '食べたものを入力'}</small>${btn('選び直す', "el('album').click()")}</div>${inputs}${memoField()}<p class="muted">写真またはメモをGoogleに送って推定します。</p>${btn('AIで解析する', 'analyze()', 'primary')}` : '<p role="status">解析中です…</p><progress></progress>'}</section>`
    );
  return (
    back +
    `<h1>${presetName ? safe(presetName) : origin === '手入力' ? '食事を入力' : '推定結果を確認'}</h1><p class="muted">${presetName ? 'この食事だけ変更します。定型セットには反映されません。' : safe(analysisNote || '分量・栄養を確認して記録してください。')}</p><form id="foodForm" onsubmit="event.preventDefault();saveFood()"><section class="box">${photo ? imageBlock() : ''}<div id="sum">${summary(totals(draft))}</div></section><div id="items">${draft.map(itemRow).join('')}</div>${btn('＋ 品目を追加', 'addItem()', 'soft')}${memoField()}<button class="primary" id="confirmFood" ${draft.length ? '' : 'disabled'}>この内容で記録</button></form>`
  );
}
function itemRow(a, i) {
  return `<details class="item"><summary><span id="desc${i}">${desc(a)}</span>　<small>編集</small></summary><div class="fields">${['品名', '量 (g)', 'kcal', 'たんぱく質 (g)', '脂質 (g)', '炭水化物 (g)'].map((s, j) => `<label>${s}<input required ${j ? 'type="number" step="0.1" min="' + '0' + '" max="9999" inputmode="decimal"' : 'maxlength="40" pattern=".*\\S.*"'} value="${safe(a[j])}" oninput="updateItem(${i},${j},this)"></label>`).join('')}</div><small>グラム数を変えると栄養値も比例します。量が不明なら0のままにします。</small>${btn('品目を外す', 'removeItem(' + i + ')')}</details>`;
}
function desc(a) {
  return safe(a[0]) + '　' + safe(a[6] || (a[1] ? a[1] + ' g' : '')) + '　' + Math.round(a[2]) + ' kcal';
}
function updateItem(i, j, input) {
  const a = draft[i],
    v = input.value;
  if (j === 1) {
    a[6] = '';
    if (!Number(v)) input._ref = null;
  }
  if (j === 1 && a[1] > 0 && Number(v) > 0 && input.validity.valid) {
    const ref = input._ref || (input._ref = a.slice());
    for (let k = 2; k <= 5; k++) {
      a[k] = Math.round(((ref[k] * Number(v)) / ref[1]) * 10) / 10;
      input.closest('details').querySelectorAll('input')[k].value = a[k];
    }
  }
  if (j > 1) input.closest('details').querySelectorAll('input')[1]._ref = null;
  a[j] = j ? Number(v) : v;
  el('desc' + i).innerHTML = desc(a);
  el('sum').innerHTML = summary(totals(draft));
}
function addItem() {
  draft.push(['', 100, 0, 0, 0, 0]);
  el('items').insertAdjacentHTML('beforeend', itemRow(draft.at(-1), draft.length - 1));
  el('items').lastElementChild.open = true;
  el('items').lastElementChild.querySelector('input').focus();
  el('confirmFood').disabled = false;
}
function removeItem(i) {
  draft.splice(i, 1);
  render();
}
document.addEventListener(
  'invalid',
  (e) => {
    let d = e.target.closest('details');
    if (d) d.open = true;
  },
  true,
);

paths.splice(1, 0, 'M3 12H21Q20 20 12 20Q4 20 3 12ZM8 8Q11 6 8 3M14 8Q17 6 14 3');
const labels = ['体重', '体脂肪率', '歩数'],
  units = ['kg', '%', '歩'],
  tones = ['#106c60', '#96502d', '#305fa0'];
