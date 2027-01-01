const moves = [
  ['ゴブレットスクワット', '脚の前側', '5 kg × 1個', '12〜20回', 3, 15],
  ['ブルガリアンスクワット', '脚の前側', '自重', '左右 8〜15回', 2, 10],
  ['腕立て伏せ', '押す', '自重', '6〜20回', 3, 10],
  ['ショルダープレス', '押す', '5 kg × 2個', '10〜20回', 2, 12],
  ['片脚デッドリフト', 'お尻・もも裏', '5 kg × 2個', '左右 8〜15回', 3, 10],
  ['ヒップリフト', 'お尻・もも裏', '自重', '12〜20回', 2, 15],
  ['片手ローイング', '引く', '5 kg × 1個', '左右 12〜25回', 3, 15],
  ['カール', '引く', '5 kg × 2個', '10〜20回', 2, 12],
  ['プランク', '体幹', '自重', '20〜60秒', 2, 30],
  ['サイドプランク', '体幹', '自重', '左右 15〜45秒', 2, 25],
];
const paths = [
  'M3 11L12 3L21 11V21H15V14H9V21H3Z',
  'M3 6H6M10 6H21M3 12H6M10 12H21M3 18H6M10 18H21',
  'M4 20V12M12 20V4M20 20V8',
];
let queue = moves.map((_, i) => i),
  logs = [],
  page = 'home',
  val = 15,
  snapshot = null;
const guide = el('guide'),
  stage = guide.querySelector('.stage'),
  screenEl = el('screen');
const curr = () => queue[0],
  unit = (i) => (i >= 8 ? '秒' : '回'),
  sets = (i) => logs.filter((l) => l.i === i && l.round === Math.floor(total() / 10)),
  total = () => logs.filter((l) => l.last).length;
const btn = (s, action, cls = 'light') =>
  `<button type="button" class="${cls}" onclick="${action}">${s}</button>`;
function go(p) {
  page = p;
  render();
  window.scrollTo(0, 0);
}
function start() {
  let i = curr();
  val = [...earlier, ...logs].filter((l) => l.i === i).at(-1)?.v || moves[i][5];
  go('train');
}
function defer() {
  snapshot = queue.slice();
  queue.push(queue.shift());
  go('home');
}
function restore() {
  queue = snapshot;
  snapshot = null;
  go('home');
}
function save() {
  let i = curr(),
    n = sets(i).length + 1,
    last = n === moves[i][4];
  logs.push({ i, v: val, n, last, round: Math.floor(total() / 10), before: queue.slice() });
  snapshot = null;
  if (last) {
    queue.shift();
    if (!queue.length) queue = moves.map((_, k) => k);
  }
  go(last ? 'done' : 'train');
}
function undo() {
  let l = logs.pop();
  queue = l.before;
  val = l.v;
  snapshot = null;
  go('train');
}
function track(n, max) {
  return (
    '<div class="track">' +
    Array.from(
      { length: max },
      (_, k) => '<i class="' + (k < n ? 'filled' : k === n ? 'next' : '') + '"></i>',
    ).join('') +
    '</div>'
  );
}
function change(d) {
  val = Math.max(1, Math.min(999, val + d));
  el('num').textContent = val;
}
