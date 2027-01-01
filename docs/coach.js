let chatWeek = null,
  trainerTab = 'weekly',
  weekNo = 1,
  chatDraft = '',
  turns = [],
  actions = [],
  tipId = 0;
const monday = -((anchor.getDay() + 6) % 7);
const weekData = (no) => {
  const start = monday - 7 * no,
    end = no ? start + 6 : 0;
  return [report(end, end - start + 1), report(end - 7, end - start + 1)];
};
const titles = ['今週の途中経過', '先週の週報', '2週前の週報', '3週前の週報', '4週前の週報'];
function openTrainer(tab = 'weekly') {
  trainerTab = tab;
  go('trainer');
}
function gainData(a, b) {
  const common = moves.map((_, i) => i).filter((i) => a.best[i] != null && b.best[i] != null);
  return common.map((i) => ({ i, delta: a.best[i] - b.best[i] }));
}
function liftText(a, b) {
  const pool = gainData(a, b),
    up = pool.filter((p) => p.delta > 0),
    top = up[0] || pool[0];
  if (!a.sessions.length) return 'この期間の筋トレ記録はありません。次に記録したセットから集計します。';
  if (!top)
    return (
      'この期間は' +
      a.days +
      '日で' +
      a.sessions.length +
      'セット。前の週にも同じ種目の記録があると、ベストを比べられます。'
    );
  const i = top.i;
  return (
    (up.length
      ? pool.length + '種目中' + up.length + '種目で前の週のベストを更新。'
      : '両方の週に記録があるのは' + pool.length + '種目です。') +
    moves[i][0] +
    'の1セットの最高は、' +
    b.best[i] +
    unit(i) +
    'から' +
    a.best[i] +
    unit(i) +
    'でした。'
  );
}
function bodyText(a, b) {
  return a.mass
    .map(({ v, count }, k) => {
      const last = b.mass[k].v;
      return v == null
        ? labels[k] + 'は未記録です。'
        : labels[k] +
            'は' +
            count +
            '日分の平均で' +
            fmt(v, k) +
            units[k] +
            (last == null
              ? '。'
              : '（前の週と比べて' + difference(v, last, k ? 'ポイント' : ' kg', 1) + '）。');
    })
    .join('');
}
function weekReport() {
  const [a, b] = weekData(weekNo),
    delta = a.sessions.length - b.sessions.length;
  const hasData = a.sessions.length || a.mass.some((m) => m.count);
  return `<div class="row wk"><button aria-label="前の週報" onclick="weekNo++;render()" ${weekNo === 4 ? 'disabled' : ''}>‹</button><div class="center"><b>${titles[weekNo]}</b><br><small>${periodLabel(a)}</small></div><button aria-label="次の週報" onclick="weekNo--;render()" ${weekNo === 0 ? 'disabled' : ''}>›</button></div>
 <section class="coachhero"><div class="row"><b>筋トレ　${a.days}日</b><span>${weekNo ? '前週' : '前週の同じ曜日まで'}　${b.sessions.length}セット</span></div><div class="row"><div><strong>${a.sessions.length}</strong> セット</div><span>${a.sessions.length && b.sessions.length ? difference(a.sessions.length, b.sessions.length, 'セット') : ''}</span></div>
 <div class="coachnums">${a.mass.map(({ v, count }, k) => `<div><span>${labels[k]}平均 ・ ${count}日分</span><br><b>${fmt(v, k)}</b> ${units[k]}</div>`).join('')}</div></section>
 ${activityLink(a.range[0], a.range.at(-1), 'この週の運動')}<section class="box coachcopy"><h2>${hasData ? '記録から分かること' : 'これから記録を始める方へ'}</h2><p>${liftText(a, b)}</p>${a.mass.some((m) => m.count) ? '<p>' + bodyText(a, b) + '</p>' : ''}
 <div class="nextidea"><b>次に試すこと</b><p>${!hasData ? '記録は空いた時間に1セットから。体重と体脂肪率も、測れた項目だけ残せます。' : a.sessions.length ? '次の種目は' + moves[curr()][0] + 'です。まとまった時間が取れない日は、1セットで中断して後から再開できます。' : '測定の記録に、筋トレの回数も加えると変化を一緒に追えます。'}</p></div>
 ${btn('この週をGeminiで振り返る', 'askGemini(true)', 'soft')}${btn('この週について相談する　→', 'askWeek()', 'primary')}</section>
 <div class="row"><small>月〜日で週1回。今週は途中経過です。</small>${btn('今週へ', 'weekNo=0;render()')}</div>
 ${btn('詳しいグラフ・今日の記録へ', "go('recap')", 'soft')}${privacy()}`;
}
function privacy() {
  return `<details class="privacy"><summary>データの扱い</summary><p>週報・質問例は端末内で処理します。Geminiへの相談は送信前に確認します。会話は再読み込みで消えます。</p><p>Gemini APIの無料枠では、相談内容や体重などの入力がGoogleの製品改善に使われることがあります。個人情報や機微な情報は送らないでください。<a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noopener">利用規約</a></p></details>`;
}
function askWeek() {
  chatWeek = weekNo;
  openTrainer('chat');
  ask(titles[weekNo] + 'で伸びた種目は？', weekNo);
}
function proposal(type, i, before, after) {
  return { type, i, before, after, status: 'pending', id: ++tipId };
}
function target(p) {
  return p.type === 'meal' ? mode : moves[p.i][4];
}
function labelTarget(p, v) {
  return p.type === 'meal' ? modes[v] : v + 'セット';
}
function topic(p) {
  return p.type === 'meal' ? '食事の記録方法' : moves[p.i][0] + 'のセット数';
}
function allowed(p, v) {
  return p.type === 'meal' || sets(p.i).length < v;
}
function writeTarget(p, v) {
  if (p.type === 'meal') mode = v;
  else moves[p.i][4] = v;
}
function chooseTip(id, yes) {
  const p = turns.find((t) => t.p?.id === id)?.p;
  if (!p || p.status !== 'pending') return;
  if (!yes) p.status = 'skip';
  else if (target(p) === p.before && allowed(p, p.after)) {
    writeTarget(p, p.after);
    p.status = 'ok';
    actions.unshift(p);
  } else p.status = 'stale';
  updateChat();
}
function revertTip(id) {
  const p = actions.find((x) => x.id === id);
  if (p?.status === 'ok' && target(p) === p.after && allowed(p, p.before)) {
    writeTarget(p, p.before);
    p.status = 'undo';
    render();
  }
}
function tipCard(p, hist = false) {
  const stale = target(p) !== p.before || !allowed(p, p.after),
    status = {
      ok: '採用済み',
      undo: '元に戻しました',
      skip: '見送りました',
      stale: '記録が変わりました。もう一度相談できます。',
    };
  return `<div class="suggest"><small>${hist ? '変更履歴' : '変更の提案'}</small><h3>${topic(p)}</h3><div class="row"><div><small>変更前</small><br>${labelTarget(p, p.before)}</div><span>→</span><div><small>変更後</small><br><b>${labelTarget(p, p.after)}</b></div></div>
 ${p.status === 'pending' ? (stale ? status.stale : `<div class="pairbtn">${btn('見送る', 'chooseTip(' + p.id + ',false)')}${btn('採用する', 'chooseTip(' + p.id + ',true)', 'primary')}</div>`) : `<p class="tag">${status[p.status]}</p>`}
 ${hist && p.status === 'ok' ? (target(p) === p.after && allowed(p, p.before) ? btn('元に戻す', 'revertTip(' + p.id + ')', 'soft') : '現在は別の設定です。') : ''}
 ${!hist && p.status === 'ok' ? btn('変更履歴を見る', "openTrainer('changes')", 'soft') : ''}</div>`;
}
function ask(q, week = null) {
  q = q.trim();
  if (!q) return;
  const follow =
    week === null &&
    chatWeek !== null &&
    /体重|体脂肪|からだ|身体|脂肪|伸び|成果|筋トレ|振り返|ベスト|回数/.test(q) &&
    !/時間|忙し|短く|食事|セットを減/.test(q);
  if (follow) week = chatWeek;
  const a = week === null ? report(0, 7) : weekData(week)[0],
    b = week === null ? report(-7, 7) : weekData(week)[1];
  const i = curr(),
    m = moves[i],
    n = sets(i).length;
  let reply,
    p = null;
  if (/痛|怪我|けが|薬|病気|めまい|しびれ|体調/.test(q))
    reply = '体調や痛みに関する判断は、この画面ではできません。メニュー変更の提案は控えます。';
  else if (/ストレッチ|有酸素|早歩き|走れ|仕事で動/.test(q))
    reply =
      '直近7日間でストレッチは' +
      minutes(0, -6, 0) +
      '分、有酸素は' +
      minutes(1, -6, 0) +
      '分です。走る予定を入れずに、仕事中の早歩きだけでも記録できます。時間が分からない日は「仕事で動いた日」を使えます。';
  else if (/食事|食べ|メモ|写真|入力|ご飯|晩酌/.test(q)) {
    reply =
      '今日の食事記録は' +
      meals.length +
      '件です。いつもの食事なら定型セットを使えます。写真を撮れないときは、食べたものを一言だけ残せます。';
    if (mode !== 2) {
      reply += '「メモを優先」にすると、食事画面の上部にメモ入力が出ます。';
      p = proposal('meal', 0, mode, 2);
    }
  } else if (/体重|体脂肪|からだ|身体|脂肪/.test(q))
    reply =
      bodyText(a, b) + '測っていない日は平均から除いています。この記録だけでは筋肉量の変化は分かりません。';
  else if (/時間|忙し|短く|少な|分だけ|疲れ|セットを減/.test(q)) {
    reply =
      '今の種目は' +
      m[0] +
      '。' +
      (n ? m[4] + 'セットのうち' + n + 'セットを記録済みです。' : '予定は' + m[4] + 'セットです。') +
      '1セットずつ記録し、途中で中断できます。';
    if (m[4] > 2 && n < 2) {
      reply += '今後も短くしたい場合は、この種目の予定を2セットに変更できます。';
      p = proposal('sets', i, m[4], 2);
    } else reply += 'いまの予定を保ったまま、残りは後に回せます。';
  } else if (week !== null || /伸び|成果|筋トレ|振り返|ベスト|回数/.test(q)) reply = liftText(a, b);
  else if (/次|何を|メニュー/.test(q))
    reply =
      '次は' +
      m[0] +
      '（' +
      m[2] +
      '）です。予定は' +
      m[3] +
      ' × ' +
      m[4] +
      'セット。今のところ' +
      n +
      'セットを記録しています。';
  else reply = '端末で回答できる質問は限られています。下の質問例から、記録の変化や時間の使い方を試せます。';
  turns.push({ q, reply, p, period: periodLabel(a) });
  chatDraft = '';
  updateChat();
}
function updateChat() {
  render();
  const last = el('thread').lastElementChild;
  if (last) last.scrollIntoView({ block: 'start' });
}
function chatPage() {
  return `<div class="context"><small>${chatWeek === null ? '直近7日' : periodLabel(weekData(chatWeek)[0]) + ' の週報'} ・ 空いた時間に1種目ずつ</small>${chatWeek === null ? '' : btn('直近7日に戻す', 'chatWeek=null;render()')}</div>
 <div id="thread">${turns.map((t) => `<section class="turn"><div class="mine">${safe(t.q)}</div><div class="answer"><b>${t.ai ? 'Gemini' : '端末のアドバイス'}</b>　<small>${t.period}　</small><p>${safe(t.reply)}</p>${t.p ? tipCard(t.p) : ''}</div></section>`).join('')}</div>
 <div class="prompts">${['今日は時間がない', '体重と体脂肪率は？', '筋トレの成果は？', '食事の入力が面倒', '次は何をする？', 'ストレッチの記録は？'].map((q) => btn(q, "ask('" + q + "')")).join('')}</div>
 <form class="composer" onsubmit="event.preventDefault();ask(chatDraft)"><label for="question">気になることを相談</label><textarea rows="2" id="question" maxlength="300" placeholder="例　忙しいので短くしたい" oninput="chatDraft=this.value;el('sendQ').disabled=!chatDraft.trim()">${safe(chatDraft)}</textarea><button class="primary" id="sendQ" ${chatDraft.trim() ? '' : 'disabled'}>端末で確認</button>${btn(coachBusy ? '回答待ち' : 'Geminiに相談', 'askGemini()', 'soft')}</form><small>質問例は端末内で回答します。Geminiに送る内容は送信前に確認できます。</small>${privacy()}${turns.length ? btn('相談をクリア', "turns=[];chatWeek=null;chatDraft='';go('trainer')") : ''}`;
}
function trainerPage() {
  return `<header><h1>AIトレーナー</h1></header>
 <div class="period aiTabs">${['週報', '相談', '変更履歴']
   .map((s, k) => {
     const tab = ['weekly', 'chat', 'changes'][k];
     return `<button onclick="openTrainer('${tab}')" aria-pressed="${trainerTab === tab}">${s}</button>`;
   })
   .join('')}</div>
 <div class="row aiNote"><small>端末で集計</small>${btn('振り返りへ ›', "go('recap')")}</div>
 ${trainerTab === 'weekly' ? weekReport() : trainerTab === 'chat' ? chatPage() : `<h2>採用した提案</h2><p class="muted">元に戻しても、記録済みのセットや食事は残ります。</p>${actions.length ? actions.map((p) => tipCard(p, true)).join('') : '<div class="box">採用した提案はまだありません。</div>'}${btn('相談する', "openTrainer('chat')", 'soft')}`}`;
}
