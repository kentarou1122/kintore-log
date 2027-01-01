const routines = [
  {
    name: '朝',
    title: '朝のストレッチ',
    sub: '胸を開いて、足首まで',
    steps: [0, 1, 4],
    color: '#106c60',
    bg: '#e0f3ec',
  },
  {
    name: '仕事の合間',
    title: '仕事の合間',
    sub: '席を立たずに肩と首をほぐす',
    steps: [0, 2],
    color: '#315e94',
    bg: '#e8effa',
  },
  {
    name: '寝る前',
    title: '寝る前のストレッチ',
    sub: 'ゆっくり全身を動かす',
    steps: [4, 3, 0, 2, 1],
    color: '#63528b',
    bg: '#f0ecfa',
  },
];
const motions = [
  ['胸を開く', '肩を下げ、胸を少し前へ。腕は斜め下に広げます。'],
  ['首を左右に向ける', '肩は正面に保ち、顔だけを楽に向けられるところまで。'],
  ['首すじを伸ばす', '反対側の肩に手を添えて、耳を肩に近づけます。'],
  ['上半身をひねる', '両手を肩に置き、腰は正面のまま上半身を回します。'],
  ['足首を動かす', '椅子の端を持ち、片脚を前に伸ばしてつま先を動かします。'],
];
kinds[0].push(...routines.map((r) => r.name + 'コース'));
let course = 0,
  previewStep = 0,
  session = null,
  stretchFrame = 0,
  finishedId = null;
const clockFmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function poseInfo(id, seconds) {
  const cycle = id === 0 ? 12 : 10,
    sec = seconds % cycle,
    side = Math.floor(seconds / 10) % 2 === 0 ? 1 : -1;
  const ease = (x) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, x)))) / 2;
  let v = ease(sec / 2) * ease((cycle - 1 - sec) / 2),
    cue = sec < 2 ? 'ゆっくり開く' : sec < cycle - 3 ? 'そのまま呼吸' : 'ゆっくり戻す';
  if (id > 0)
    cue =
      sec < 2
        ? id === 2
          ? '傾ける'
          : id === 3
            ? '上体を回す'
            : '顔を向ける'
        : sec < 7
          ? 'そのまま呼吸'
          : '正面に戻る';
  if (id === 4) {
    const z = seconds % 30;
    return {
      v: ease(z / 2) * ease((30 - z) / 2),
      side: seconds < 30 ? 1 : -1,
      flex: Math.sin(((z - 2) * Math.PI * 2) / 5),
      cue:
        z < 2
          ? '脚を伸ばす'
          : z >= 27
            ? '足を下ろす'
            : (z - 2) % 5 < 2.5
              ? 'つま先を遠くへ'
              : 'つま先を手前へ',
    };
  }
  return { v, side, cue, flex: 0 };
}
function person(id, p) {
  const ink = '#183942',
    skin = '#ffdbba',
    shirt = 'var(--accent)',
    pants = '#304f5d',
    s = p.side,
    v = p.v;
  const line = (a, b, c, d, w, col) =>
    `<path d="M${a} ${b}L${c} ${d}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const limb = (a, b, c, d, w, col) => line(a, b, c, d, w + 3, ink) + line(a, b, c, d, w, col);
  const circle = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const hand = (x, y) => circle(x, y, 7, ink) + circle(x, y, 5.5, skin);
  const arm = (x, y, ex, ey, wx, wy) =>
    limb(x, y, ex, ey, 13, skin) +
    limb(ex, ey, wx, wy, 12, skin) +
    limb(x, y, x + (ex - x) * 0.45, y + (ey - y) * 0.45, 17, shirt) +
    hand(wx, wy);
  function head(x, y, yaw, tilt) {
    return `<g transform="translate(${x} ${y}) rotate(${tilt} 0 20)" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round">
 <path fill="${skin}" d="M-16 -8Q-18 17 0 20Q18 17 16 -8Z"/>
 <path fill="${ink}" d="M-15 6Q-25 -16 -7 -19Q2 -25 12 -18Q23 -19 16 4L12 -7Q2 -4 -7 -10L-13 -3Z"/>
 <g transform="translate(${yaw * 9} 0) scale(${1 - Math.abs(yaw) * 0.42} 1)">
 ${circle(-6, 2, 1, ink)}${circle(6, 2, 1, ink)}<path d="M-3 11Q0 13 3 11" stroke-width="1.3" fill="none"/></g>${Math.abs(yaw) > 0.55 ? circle(-yaw * 15, 4, 3, skin) : ''}</g>`;
  }
  const floor = `<ellipse cx="160" cy="228" rx="113" ry="6" fill="var(--accent)" opacity=".11"/>`;
  if (id === 4) {
    const chair =
      line(81, 85, 85, 216, 8, '#93abae') +
      line(132, 148, 135, 222, 8, '#93abae') +
      line(78, 146, 150, 146, 11, '#6e9294');
    const a = v * 1.46,
      kx = 167,
      ky = 135 - 5 * v,
      tx = kx + 76 * Math.sin(a),
      ty = ky + 76 * Math.cos(a);
    const leg =
      limb(108, 132, kx, ky, 23, pants) +
      limb(kx, ky, tx, ty, 17, pants) +
      limb(
        tx,
        ty + 3,
        tx + 23 * Math.cos(-a * 0.65 + p.flex * 0.6 * v),
        ty + 3 + 23 * Math.sin(-a * 0.65 + p.flex * 0.6 * v),
        12,
        'white',
      );
    return (
      floor +
      chair +
      limb(114, 131, 152, 135, 22, '#52717c') +
      limb(152, 135, 146, 214, 16, '#52717c') +
      limb(146, 218, 168, 218, 12, 'white') +
      leg +
      line(109, 48, 108, 70, 15, skin) +
      limb(109, 75, 110, 121, 39, shirt) +
      head(111, 37, 1, 0) +
      arm(105, 67, 101, 103, 96, 139) +
      circle(tx, ty, 4, '#f48260')
    );
  }
  const turn = id === 3 ? s * v : 0,
    dx = turn * 10,
    wide = 27 - 9 * Math.abs(turn),
    h = id === 0 ? 3 * v : 0;
  let out =
    floor +
    line(118, 149, 115, 222, 7, '#92aeb0') +
    line(202, 149, 205, 222, 7, '#92aeb0') +
    line(110, 148, 210, 148, 12, '#75999a');
  for (const j of [-1, 1]) {
    const k = 160 + j * 28;
    out +=
      limb(160 + j * 14, 131, k, 145, 24, pants) +
      limb(k, 145, k + j * 2, 211, 17, pants) +
      limb(k + j * 2, 218, k + j * 15, 219, 12, 'white');
  }
  out +=
    line(160 + dx, 45 - h, 160 + dx, 69 - h, 14, skin) +
    `<path d="M132 130L${160 + dx - wide} 66Q${160 + dx - wide} 55 ${151 + dx} ${55 - h}Q${160 + dx} ${65 - h} ${169 + dx} ${55 - h}Q${160 + dx + wide} 55 ${160 + dx + wide} 66L188 130Q160 137 132 130Z" fill="${shirt}" stroke="${ink}" stroke-width="2"/>`;
  for (const j of [-1, 1]) {
    const x = 160 + dx + j * wide,
      y = 67 - h;
    if (id === 0) {
      const a = 0.15 + 0.83 * v;
      out += arm(
        x,
        y,
        x + j * 39 * Math.sin(a),
        y + 39 * Math.cos(a),
        x + j * 77 * Math.sin(a),
        y + 77 * Math.cos(a),
      );
    } else if (id === 2 && j === s) {
      const f = Math.min(1, v * 2.1);
      out += arm(x, y, x + j * (9 - 19 * f), 105 - 3 * f, 160 + j * (27 - 46 * f), 138 - 73 * f);
    } else if (id === 3) {
      out += arm(x, y, 160 + dx + j * 17 + turn * 10, 102, 160 + dx - j * (wide - 8), 65);
    } else out += arm(x, y, x + j * 9, 105, 160 + j * 27, 138);
  }
  if (id === 0) out += line(150, 72 - h, 170, 72 - h, 4, '#ff9779');
  if (id === 2 && v > 0.3) out += line(160 - s * 7, 49, 160 - s * 16, 56, 5, '#ff9573');
  return out + head(160 + dx, 36 - h, id === 1 ? s * v : turn, id === 2 ? s * 19 * v : 0);
}
function routineSelect(i) {
  course = i;
  previewStep = 0;
  render();
}
function openStretch() {
  if (!['playing', 'completed'].includes(page)) course = prefs.course;
  previewStep = 0;
  go('stretch');
}
function startStretch() {
  if (session) return;
  session = { ms: -3000, last: performance.now(), paused: false, step: 0 };
  go('playing');
}
function pauseStretch(force = false) {
  if (!session) return;
  if (force && session.paused) return;
  session.paused = !session.paused;
  session.last = performance.now();
  render();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden && session) pauseStretch(true);
});
function cancelStretch() {
  if (!session) return;
  pauseStretch(true);
  const d = el('editor');
  d.innerHTML = `<h2>ここで終了しますか？</h2><p>途中で終了すると自動記録されません。実施した分はあとから手入力できます。</p>${btn('続ける', "el('editor').close();pauseStretch()", 'primary')}${btn('記録せずに終了', "el('editor').close();session=null;openStretch()", 'soft')}`;
  d.showModal();
}
function endStretch() {
  if (!session) return;
  session = null;
  finishedId = ++serial;
  const r = routines[course];
  entries.push({ day: 0, k: 0, t: 5 + course, m: r.steps.length, id: finishedId });
  previousEntry = null;
  notice = '';
  weekOffset = 0;
  go('completed');
}
function undoStretch() {
  const j = entries.findIndex((a) => a.id === finishedId);
  if (j >= 0) entries.splice(j, 1);
  finishedId = null;
  openActive();
}
function stretchView() {
  const r = routines[course],
    play = page === 'playing',
    stage = play ? session.step : previewStep,
    id = r.steps[stage],
    motion = motions[id];
  const done = page === 'completed';
  const heading = `<header><h1>ストレッチ</h1><small>椅子に座って</small></header>`;
  if (done)
    return (
      heading +
      `<section class="box center finish"><div class="checkmark">✓</div><h2>${r.title}　完了</h2><p>ストレッチを <b>${r.steps.length}分</b> 自動記録しました。</p><div class="notice">今週の合計　${minutes(0, monday, 0)}分 ${targets[0] ? '/ ' + targets[0] + '分' : ''}</div>${btn('運動の記録を見る', 'openActive()', 'primary')}${btn('コースに戻る', 'openStretch()', 'soft')}${btn('今回の記録を取り消す', 'undoStretch()')}</section>`
    );
  return `<div class="routine" style="--accent:${r.color};--paper:${r.bg}">
 ${play ? `<div class="row"><b>${r.title} ・ ${stage + 1}/${r.steps.length}</b>${btn('終了', 'cancelStretch()')}</div>` : heading + `<div class="rTabs">${routines.map((a, i) => `<button onclick="routineSelect(${i})" aria-pressed="${i === course}">${a.name}<small>${a.steps.length}分</small></button>`).join('')}</div><p class="center tag">${r.sub}</p>`}
 <section class="figure"><div class="row"><b>${motion[0]}</b><span id="sideTag"></span></div><svg id="pose" viewBox="0 0 320 238" role="img" aria-label="${motion[0]}の動作見本"></svg>
 <div class="center" id="cueText"></div><p class="center">${motion[1]}</p></section>
 ${
   play
     ? `<div class="timerline"><div><small id="whatTime">準備</small><div id="clock">0:03</div></div><div class="rightTime"><small>コース残り</small><b id="whole"></b></div></div><div class="runbar"><i id="timeFill"></i></div>
 <p class="muted center">${r.steps[stage + 1] != null ? '次は ' + motions[r.steps[stage + 1]][0] : '最後の動きです。終了後、自動で記録します。'}</p>
 ${btn(session.paused ? '▶ 再開する' : 'Ⅱ 一時停止', 'pauseStretch()', 'primary')}<p class="center muted">痛みがあれば中止してください。</p>`
     : `<p class="muted">車輪のない安定した椅子に座り、足裏を床につけます。無理に伸ばさず、痛みがあれば中止してください。</p>
 ${btn(r.steps.length + '分コースを始める', 'startStretch()', 'primary')}
 <p class="muted center">3秒後に開始 ・ 終わると自動記録</p>
 <section class="box"><div class="row"><h2>動きを確認</h2><small>各1分</small></div>${r.steps.map((a, j) => `<button class="previewRow" aria-pressed="${stage === j}" onclick="previewStep=${j};render();scrollTo(0,0)">${j + 1}　${motions[a][0]} <span>見本 ›</span></button>`).join('')}</section>
 ${btn('運動の記録へ', 'openActive()', 'soft')}<small>画面を離れると一時停止します。<br>動作の参考　NHS <a href="https://www.nhs.uk/live-well/exercise/sitting-exercises/" target="_blank" rel="noopener">座って行う運動</a>・<a href="https://www.nhs.uk/live-well/exercise/flexibility-exercises/" target="_blank" rel="noopener">柔軟運動</a>。時間はコースごとの目安です。</small>`
 }</div>`;
}
function animateRoutine() {
  cancelAnimationFrame(stretchFrame);
  if (!['stretch', 'playing'].includes(page)) return;
  const startAt = performance.now(),
    r = routines[course],
    playing = page === 'playing';
  let lastPaint = -100;
  function paint(now) {
    if (playing && !session) return;
    if (playing && !session.paused) {
      const dt = Math.max(0, now - session.last);
      session.last = now;
      if (dt > 2500) {
        pauseStretch(true);
        return;
      }
      session.ms += dt;
    }
    if (playing && session.ms >= 60000 * r.steps.length) {
      endStretch();
      return;
    }
    let secs = playing ? session.ms / 1000 : (now - startAt) / 1000;
    const step = playing ? Math.max(0, Math.floor(secs / 60)) : previewStep;
    if (playing && step !== session.step) {
      session.step = step;
      render();
      return;
    }
    const id = r.steps[step],
      time = Math.max(0, secs) % 60,
      info = poseInfo(id, time),
      paused = playing && session.paused;
    if (now - lastPaint >= 33 || paused) {
      lastPaint = now;
      el('pose').innerHTML = person(id, info);
      el('sideTag').textContent =
        secs < 0
          ? '準備'
          : id === 0
            ? '左右一緒'
            : (info.side > 0 ? '自分の左' : '自分の右') + (id === 4 ? '脚' : 'へ');
      el('cueText').textContent = paused ? '一時停止中' : secs < 0 ? '姿勢を整えましょう' : info.cue;
      if (playing) {
        el('clock').textContent = clockFmt(Math.ceil(secs < 0 ? -secs : 60 - time));
        el('whatTime').textContent = secs < 0 ? '準備' : 'この動きの残り';
        el('whole').textContent = clockFmt(Math.ceil(r.steps.length * 60 - Math.max(0, secs)));
        el('timeFill').style.width = (Math.max(0, secs) / (60 * r.steps.length)) * 100 + '%';
      }
    }
    if (!paused) stretchFrame = requestAnimationFrame(paint);
  }
  paint(performance.now());
}
