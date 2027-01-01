const moveInfo = [
  null,
  [
    '前もも・お尻',
    '立つ',
    '腰を下ろす',
    '前足の裏で床を押す',
    '膝はつま先と同じ向きに',
    '動かない低い台に後ろ足の甲を置き、前足は足裏全体を床につけます。',
    '上体を少し前に傾け、前の膝を曲げながら腰をゆっくり下ろします。',
    '前足で床を押して戻ります。反対の脚も同じように行います。',
    '前の膝が内側に入る、かかとが浮く',
    '前脚の太ももとお尻',
    'ふらつくときは後ろ足を床に置き、支えを使います。',
  ],
  [
    '胸・二の腕',
    '腕を伸ばす',
    '胸を下ろす',
    '頭からかかとまで一直線',
    '腰と胸を一緒に下ろす',
    '肩幅を目安に手を置き、つま先で支えて体を一直線にします。',
    'お腹に力を入れ、肘を斜め後ろに曲げて胸を床に近づけます。',
    '両手で床を押し、腰と胸を一緒に戻します。',
    '腰が落ちる、あごだけを床に近づける',
    '胸と二の腕の後ろ',
    'きついときは膝をついて行います。',
  ],
  [
    '肩・二の腕',
    '肩の高さ',
    '頭上へ',
    '手首をまっすぐに',
    '肩をすくめず上に押す',
    '安定した背もたれ付きの椅子に座り、両足を床につけます。',
    'ダンベルを肩の横に構え、手のひらを前へ。肘の上に手首をそろえます。',
    '腰を反らさず頭上に押し上げ、ゆっくり肩の高さに戻します。',
    '背中を反らす、手首が後ろに折れる',
    '肩と二の腕の後ろ',
    '重さを制御できないときは、重りなしで動きを確認します。',
  ],
  [
    'お尻・もも裏',
    '片脚で立つ',
    '股関節を曲げる',
    '軸脚の膝は軽く曲げる',
    '背中と後ろ脚を長く保つ',
    '両手にダンベルを持ち、軸脚の膝を軽く曲げて反対の足を浮かせます。',
    'お尻を引き、浮かせた脚を後ろへ伸ばします。背中を丸めず、重りは軸脚の近くへ。',
    '軸脚で床を押し、股関節を伸ばして立ちます。左右を交代します。',
    '骨盤が横に開く、重りを床につけようと背中が丸まる',
    '軸脚のもも裏とお尻',
    '不安定なら重りを置き、壁に手を添えて浅く倒します。',
  ],
  [
    'お尻・もも裏',
    '仰向け',
    '腰を上げる',
    '足裏を床につける',
    '肩・腰・膝を一直線に',
    '仰向けで膝を曲げ、足を腰幅に開いて足裏を床につけます。',
    'お腹に力を入れて足裏で床を押し、お尻を持ち上げます。',
    '肩から膝までが一直線になる位置で止め、ゆっくり下ろします。',
    '腰を反らして高く上げすぎる',
    'お尻ともも裏',
    '首で支えず、肩と上背部を床につけておきます。',
  ],
  [
    '背中・肩の後ろ',
    '腕を下ろす',
    '肘を引く',
    '重りは肩の下に',
    '肘を腰の方向へ引く',
    '片手にダンベルを持ち、反対の手を安定した台につきます。',
    '膝を軽く曲げ、背中をまっすぐに保って股関節から前傾します。',
    '体をひねらず肘を後ろに引き、ゆっくり下ろします。左右を交代します。',
    '勢いで体をひねる、肩が耳に近づく',
    '背中と肩の後ろ',
    '台が滑ったり傾いたりしないか先に確認します。',
  ],
  [
    '力こぶ',
    '腕を下ろす',
    '肘を曲げる',
    '脇を軽く締める',
    '肘の位置を動かさない',
    '両手にダンベルを持ち、手のひらを前に向けて立ちます。',
    '手首をまっすぐに保ち、肘を体の横に置いたまま重りを持ち上げます。',
    '反動を使わず、ゆっくり腕を伸ばして戻します。',
    '上体を後ろへ振る、肘が前に出る',
    '上腕の前側',
    '重りを振り上げないと動かせない場合は、軽いものに替えます。',
  ],
  [
    'お腹・体幹',
    '膝をつく',
    '姿勢を保つ',
    '肩の下に肘を置く',
    '腰の高さを保ち、呼吸を続ける',
    'うつ伏せで肩の真下に肘を置き、前腕とつま先で床を支えます。',
    '膝を浮かせ、頭からかかとまでをまっすぐにします。',
    '呼吸を続けながら姿勢を保ち、終わったら膝を床につきます。',
    '腰が反る、お尻だけが高くなる',
    'お腹まわり全体',
    '姿勢を保てなくなったら、時間の途中でも膝を下ろします。',
  ],
  [
    '脇腹・体幹',
    '横向き',
    '姿勢を保つ',
    '肩の下に肘を置く',
    '頭・腰・足を一直線に',
    '横向きになり、肩の下に肘を置きます。脚を伸ばして足を重ねます。',
    '前腕と下の足の外側で床を押し、腰を持ち上げます。',
    '胸を正面に向けたまま呼吸を続けます。ゆっくり下りて反対側も行います。',
    '腰が下がる、胸が床を向く',
    '床に近い側の脇腹',
    '負荷を下げるときは膝を曲げ、下の膝で支えます。',
  ],
];
const references = [
  null,
  'https://health.clevelandclinic.org/squat-variations',
  'https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/',
  'https://www.acefitness.org/resources/everyone/exercise-library/45/seated-overhead-press/',
  'https://www.acefitness.org/resources/everyone/exercise-library/329/single-leg-romanian-deadlift/',
  'https://www.acefitness.org/resources/everyone/exercise-library/49/glute-bridge/',
  'https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/bent-over-row/vid-20084680',
  'https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/biceps-curl/vid-20084675',
  'https://www.acefitness.org/resources/everyone/exercise-library/32/front-plank/',
  'https://www.acefitness.org/resources/everyone/exercise-library/101/side-plank-with-straight-leg/',
];
let libraryIndex = 1,
  originPage = 'menu',
  animFrame = 0;
function formArt(i, z, bad = false) {
  const ink = '#17363f',
    skin = '#ffdbbc',
    top = '#40b6a0',
    dark = '#315263',
    red = '#f97b63',
    white = '#fff',
    far = '#b8ccc9',
    rad = Math.PI / 180;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]],
    vec = (a, r) => [r * Math.cos(a * rad), r * Math.sin(a * rad)],
    mid = (a, b, t) => [a[0] * (1 - t) + b[0] * t, a[1] * (1 - t) + b[1] * t];
  let out = '',
    box = '0 0 360 345';
  const dot = (p, r, c) => (out += `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${c}"/>`);
  const line = (a, b, w, c) =>
    (out += `<path d="M${a}L${b}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`);
  function seg(a, b, w, c) {
    line(a, b, w + 3.4, ink);
    line(a, b, w, c);
  }
  function hot(a, b, w = 8) {
    line(mid(a, b, 0.21), mid(a, b, 0.72), w, red);
  }
  function local(a, ang, svg) {
    out += `<g transform="translate(${a}) rotate(${ang})" stroke="${ink}" stroke-width="1.9" stroke-linejoin="round">${svg}</g>`;
  }
  function ik(a, b, u, l, sign) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      d = Math.max(1, Math.hypot(dx, dy)),
      x = (u * u + d * d - l * l) / (2 * d),
      h = sign * Math.sqrt(Math.max(0, u * u - x * x));
    return [a[0] + (dx * x - dy * h) / d, a[1] + (dy * x + dx * h) / d];
  }
  function floor(y) {
    out += `<ellipse cx="180" cy="${y + 2}" rx="147" ry="5" fill="#d3e5df"/>`;
    line([16, y], [344, y], 1.5, '#91b3aa');
  }
  function bench(x, y, w, base) {
    for (const pos of [x + 8, x + w - 8]) seg([pos, y + 4], [pos, base - 5], 7, '#8ba7a6');
    seg([x, y + 4], [x + w, y + 4], 10, '#68878a');
  }
  function shoe(a, angle = 0) {
    local(
      a,
      angle,
      `<path fill="white" d="M-8 -4Q0 0 8 -5L17 2Q30 3 29 11H-10Z"/><path d="M-10 8H28M10 0L7 4" fill="none"/>`,
    );
  }
  function leg(h, k, a, back = false, area = 0, angle = 0) {
    seg(k, a, back ? 15 : 18, back ? '#edba95' : skin);
    seg(h, k, back ? 22 : 26, back ? '#577181' : dark);
    if (area === 1 || area === 2) hot(h, k, 11);
    if (area === 2) dot(h, 12, red);
    if (angle != null) shoe(a, angle);
  }
  function torso(h, s, face = 1, front = false, area = 0) {
    const ang = Math.atan2(s[1] - h[1], s[0] - h[0]) / rad + 90,
      L = Math.hypot(s[0] - h[0], s[1] - h[1]);
    const pt = (x, y) => add(add(h, vec(ang, x)), vec(ang - 90, y));
    seg(h, s, front ? 44 : 35, top);
    seg(mid(h, s, -0.03), mid(h, s, 0.07), front ? 44 : 35, dark);
    seg(s, pt(0, L + 23), 13, skin);
    if (area === 1) line(pt(face * 12, L * 0.68), pt(face * 13, L * 0.93), 9, red);
    if (area === 2) line(pt(face * 13, L * 0.25), pt(face * 13, L * 0.64), 8, red);
    if (area === 3) line(pt(-face * 12, L * 0.56), pt(-face * 11, L * 0.98), 10, red);
    const head = pt(0, L + 34);
    local(
      head,
      ang,
      front
        ? `<path d="M-15 -6Q-17 17 0 18Q17 17 15 -6Z" fill="${skin}"/><path fill="${ink}" d="M-15 2Q-22 -14 -6 -17Q9 -22 16 -12L15 0L9 -7Q0 -4 -9 -9Z"/><path d="M-6 1v3M6 1v3M-3 10q3 2 6 0" fill="none"/>`
        : `<g transform="scale(${face} 1)"><path fill="${skin}" d="M-12 -8L12 -9L14 -2L18 4L14 6Q14 20 1 15L-11 9Z"/><path fill="${ink}" d="M-11 11Q-23 -6 -11 -15Q0 -21 15 -14L14 -7L3 -8L0 1Q-7 -5 -6 5Z"/><path d="M10 0v3" fill="none"/></g>`,
    );
  }
  function arm(s, e, w, area = 0, back = false) {
    seg(s, e, 16, back ? '#d6b59c' : skin);
    seg(e, w, 13, back ? '#d6b59c' : skin);
    seg(s, mid(s, e, 0.4), 19, back ? '#368779' : top);
    if (area === 1) hot(s, e, 8);
    if (area === 2) dot(s, 10, red);
    dot(w, 8, ink);
    dot(w, 6.3, skin);
  }
  function db(w, rot = 0, end = false) {
    if (end) {
      dot(w, 14, ink);
      dot(w, 10, '#476a7b');
      dot(w, 4, '#b7cdcf');
      return;
    }
    local(
      w,
      rot,
      `<rect x="-21" y="-4" width="42" height="8" rx="2" fill="#829da9"/><rect x="-23" y="-11" width="10" height="22" rx="3" fill="${dark}"/><rect x="13" y="-11" width="10" height="22" rx="3" fill="${dark}"/><rect x="-7" y="-7" width="14" height="13" rx="4" fill="${skin}"/>`,
    );
  }
  if (i === 1) {
    floor(330);
    bench(24, 246, 57, 330);
    const a = [239, 318],
      h = [195 - 23 * z, 160 + 71 * z],
      s = add(h, vec(-83 + 10 * z, 77)),
      rear = [77, 238],
      k = ik(h, a, 86, 82, -1),
      bk = ik(h, rear, 84, 82, -1);
    leg(h, bk, rear, true, 0, null);
    seg(rear, [52, 239], 11, white);
    leg(h, k, bad ? [239, 303] : a, false, 1, bad ? 29 : 0);
    torso(h, s);
    dot(h, 12, red);
    arm(s, add(s, [-29, 39]), add(h, [6, -11]));
  } else if (i === 2 || i === 8) {
    box = '0 38 360 192';
    floor(187);
    const pl = i === 8,
      ank = [51, 159],
      ang = pl ? -4 - 3 * z : -16 + 13 * z;
    const sh = add(ank, vec(ang, 221)),
      hip = pl ? mid([177, 163], mid(ank, sh, 0.62), z) : mid(ank, sh, 0.62);
    if (bad) hip[1] -= 43;
    const knee = pl ? mid([116, 174], mid(ank, hip, 0.5), z) : mid(ank, hip, 0.5);
    const wrist = pl ? [317, 178] : [264, 178],
      elbow = pl ? [sh[0], 178] : ik(sh, wrist, 40, 40, 1);
    leg(hip, knee, ank, false, 0, null);
    seg([43, 156], [61, 180], 10, white);
    torso(hip, sh, 1, false, pl ? 2 : 1);
    arm(sh, elbow, wrist, pl ? 0 : 1);
    line(wrist, add(wrist, [16, 2]), 10, skin);
    if (!pl) dot(add(sh, [10, 8]), 7, red);
  } else if (i === 3) {
    floor(330);
    bench(130, 224, 100, 330);
    seg([180, 112], [180, 219], 45, '#85a9a6');
    const h = [180, 209],
      sh = [180, 128];
    for (const j of [-1, 1])
      leg(add(h, [j * 13, 0]), [180 + j * 33, 238], [180 + j * 35, 318], false, 0, null);
    shoe([215, 318]);
    out += '<g transform="translate(290 0) scale(-1 1)">';
    shoe([145, 318]);
    out += '</g>';
    torso(h, sh, 1, true);
    for (const j of [-1, 1]) {
      const s = [180 + j * 26, 128],
        a = 19 - 102 * z,
        e = add(s, [j * 48 * Math.cos(a * rad), 48 * Math.sin(a * rad)]),
        w = add(e, [j * (-1 - 4 * z), -49]);
      arm(s, e, w, 2);
      db(w, bad ? j * 46 : 0);
    }
  } else if (i === 4) {
    floor(330);
    const a = [174, 318],
      k = [180 + 6 * z, 237],
      h = add(k, vec(-100 - 19 * z, 83)),
      ang = -87 + 63 * z,
      sh = add(h, vec(ang, 79)),
      bk = add(h, vec(ang + 183 + (bad ? -38 : 0), 74)),
      ba = add(bk, vec(ang + 183 + (bad ? -38 : 0), 77));
    leg(h, bk, ba, true, 0, ang + 93);
    const w = add(sh, [4, 93]);
    arm(add(sh, [8, -2]), add(sh, [11, 44]), add(w, [12, 0]), 0, true);
    db(add(w, [12, 0]), 0, true);
    leg(h, k, a, false, 2);
    torso(h, sh);
    dot(h, 11, red);
    arm(sh, add(sh, [-4, 47]), add(w, [-8, 0]));
    db(add(w, [-8, 0]), 0, true);
  } else if (i === 5) {
    box = '0 35 360 192';
    floor(185);
    const sh = [79, 165],
      h = add(sh, vec((bad ? -42 : -23) * z, 99)),
      a = [264, 173],
      k = ik(h, a, 84, 81, -1);
    leg(h, k, a, false, 2);
    seg(sh, h, 33, top);
    seg(add(sh, [-2, 0]), add(sh, [-28, 0]), 13, skin);
    local(
      [42, 165],
      -90,
      `<path d="M-13 -10Q-7 -22 10 -12L14 -3L18 4L13 6L10 14L-11 12Z" fill="${skin}"/><path d="M-15 9Q-24 -11 -8 -17Q10 -20 13 -10L2 -4Z" fill="${ink}"/><path d="M10 0v3"/>`,
    );
    dot(h, 17, dark);
    dot(h, 12, red);
    arm(sh, [123, 176], [171, 177]);
  } else if (i === 6) {
    floor(330);
    bench(258, 216, 65, 330);
    const h = [124, 183],
      s = [195, 150],
      a = [139, 318],
      w = [196 - 35 * z, 243 - 59 * z];
    leg(h, [145, 248], [101, 318], true);
    leg(h, [172, 249], a);
    arm(add(s, [7, -4]), [237, 181], [266, 209], 0, true);
    torso(h, s, 1, false, 3);
    if (bad) {
      s[1] -= 16;
      s[0] += 7;
      dot(s, 12, top);
    }
    arm(s, ik(s, w, 47, 46, 1), w);
    db(w, 0, true);
  } else if (i === 7) {
    floor(330);
    const h = [173, 162],
      sh = [173, 86],
      e = bad ? [206, 118] : [175, 133],
      w = add(e, vec(86 - 136 * z, 48));
    leg(h, [179, 239], [166, 318]);
    torso(h, sh);
    arm(sh, e, w, 1);
    db(w, 0, true);
  } else if (i === 9) {
    box = '0 24 360 208';
    floor(194);
    const a = [53, 180],
      sh = [268, 112],
      h = mid([164, 169], mid(a, sh, 0.57), bad ? 0 : z);
    leg(h, mid(h, a, 0.52), a, false, 0, null);
    seg([50, 187], [67, 167], 10, white);
    torso(h, sh, 1, true, 2);
    const s = add(sh, [0, 21]),
      e = [268, 185];
    arm(s, e, [314, 185]);
    arm(add(sh, [0, -21]), [213, 94 + 30 * (1 - z)], add(h, [15, -16]));
  }
  return { box, out };
}

let phase = 0,
  moving = false,
  flipped = false;
function openLib(k, from = 'menu') {
  originPage = from;
  libraryIndex = k;
  go('library');
}
function comparePoses(k) {
  const names = [
    '',
    'かかとが浮く',
    'お尻が高すぎる',
    '手首が傾く',
    '後ろ足が下がる',
    '腰を上げすぎる',
    '肩をすくめる',
    '肘が前に出る',
    'お尻が高すぎる',
    '腰が落ちる',
  ];
  const good = [
    '',
    '足裏全体で支える',
    '体を一直線に',
    '手首はまっすぐ',
    '背中と脚をそろえる',
    '肩から膝を一直線に',
    '肩を下げて引く',
    '肘は体の横に',
    '腰の位置を保つ',
    '腰を持ち上げる',
  ];
  return `<div class="pair">${[false, true]
    .map((b) => {
      const a = formArt(k, k === 3 ? 0.35 : k === 2 ? 0.1 : 1, b);
      return `<div><b>${b ? '△ 見直し' : '○ 目安'}</b><svg role="img" aria-label="${b ? names[k] : good[k]}" viewBox="${a.box}">${a.out}</svg>${b ? names[k] : good[k]}</div>`;
    })
    .join('')}</div>`;
}
function guidePanel(k) {
  if (k === 0) return '<div id="firstGuide"></div>';
  const a = moveInfo[k],
    src = k === 1 ? 'Cleveland Clinic' : k === 6 || k === 7 ? 'Mayo Clinic（動画）' : 'ACE';
  return `<section class="stage demoStage"><div class="row"><b id="phaseName"></b><small><i class="dot"></i>${a[0]}</small></div>
 <svg id="liftFigure" role="img" aria-label="${moves[k][0]}のフォーム"></svg>
 <div id="liftCue"></div><input aria-label="動作の位置" type="range" min="0" max="1000" id="rangeMove" value="0" oninput="freezeMove(${k},this.value/1000)">
 <nav><button id="motionToggle" onclick="moving=!moving;paintLift(${k})"></button><button id="beforePose" onclick="freezeMove(${k},0)">${a[1]}</button><button id="afterPose" onclick="freezeMove(${k},.5)">${a[2]}</button></nav>
 <div class="row under"><small>${k >= 8 ? '保持中は呼吸を続けます' : '動作の速さは見本です'}</small>${[1, 4, 6, 9].includes(k) ? btn('左右反転', 'flipArt()') : ''}</div></section>
 <details open><summary>やり方</summary><ol>${a
   .slice(5, 8)
   .map((v) => '<li>' + v + '</li>')
   .join('')}</ol><p class="muted">${a[10]}</p></details>
 <details><summary>フォームを比べる</summary>${comparePoses(k)}<div class="compareLift"><p><b>○ ここを意識</b><br>${a[3]}。 ${a[4]}。</p><p><b>△ 見直すポイント</b><br>${a[8]}。</p></div></details>
 <details open><summary>効いている目安・中止の目安</summary><p>${a[9]}に力が入るのが目安です。</p><div class="warn">痛みが出たり、姿勢を保てなくなったりしたら中止してください。</div></details>
 <footer>動作の参考　<a target="_blank" rel="noopener" href="${references[k]}">${src}（英語）</a><br>動きは模式図です。${[4, 6, 7].includes(k) ? '横から見た図では、奥の手足や重りが重なります。' : ''}</footer>`;
}
function flipArt() {
  flipped = !flipped;
  el('liftFigure').style.transform = flipped ? 'scaleX(-1)' : '';
}
function freezeMove(k, p) {
  moving = false;
  phase = p;
  paintLift(k);
}
function paintLift(k) {
  if (!el('liftFigure')) return;
  const a = moveInfo[k],
    hold = k >= 8,
    v = hold ? Math.min(1, Math.min(phase, 1 - phase) * 5) : phase < 0.5 ? 2 * phase : 2 - 2 * phase,
    z = (1 - Math.cos(Math.PI * v)) / 2;
  const { box, out } = formArt(k, z),
    svg = el('liftFigure');
  svg.setAttribute('viewBox', box);
  svg.innerHTML = out;
  el('rangeMove').value = Math.round(phase * 1000);
  el('phaseName').textContent = z < 0.02 ? a[1] : z > 0.98 ? a[2] : phase < 0.5 ? '動作中' : '戻す';
  el('liftCue').textContent = z < 0.43 ? a[3] : a[4];
  el('motionToggle').textContent = moving ? 'Ⅱ 停止' : '▶ 再生';
  el('beforePose').setAttribute('aria-pressed', !moving && z < 0.01);
  el('afterPose').setAttribute('aria-pressed', !moving && z > 0.99);
}
function mountLift(k) {
  cancelAnimationFrame(animFrame);
  phase = 0;
  flipped = false;
  moving = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!k) {
    el('firstGuide').append(guide);
    t = 0;
    run = moving;
    draw();
    return;
  }
  let now = performance.now();
  paintLift(k);
  function step(ms) {
    if (!el('liftFigure')) return;
    if (moving && ms - now >= 33) {
      phase = (phase + Math.min(90, ms - now) / (k >= 8 ? 10500 : 6000)) % 1;
      paintLift(k);
      now = ms;
    }
    if (!moving) now = ms;
    animFrame = requestAnimationFrame(step);
  }
  animFrame = requestAnimationFrame(step);
}
function libPage() {
  const k = libraryIndex,
    a = moves[k];
  return `<header>${btn('‹ 種目一覧', "go('menu')", 'back')}<small>やり方　${k + 1} / 10</small>${btn('今日へ ›', "go('home')", 'back')}</header>
 <div class="libSelect"><button aria-label="前の種目" onclick="openLib(${(k + 9) % 10})">‹</button><select aria-label="種目を選ぶ" onchange="openLib(+this.value)">${moves.map((m, j) => `<option ${j === k ? 'selected' : ''} value="${j}">${m[0]}</option>`).join('')}</select><button aria-label="次の種目" onclick="openLib(${(k + 1) % 10})">›</button></div>
 <div class="center muted">${a[1]} ・ ${a[2]}　${a[3]} × ${a[4]}セット</div>${guidePanel(k)}
 ${k === curr() ? btn('この種目を記録する', 'start()', 'primary') : btn('次の種目の見本へ ›', 'openLib(' + ((k + 1) % 10) + ')', 'soft')}`;
}
function directory() {
  return `<details class="box"><summary>全10種目のやり方</summary>${moves.map((m, k) => `<button class="allMoves" onclick="openLib(${k})">${m[0]}<span>›</span></button>`).join('')}</details>`;
}

// 日付は端末の暦日。画面内の相対日付は保存時に絶対日付へ変換する。
