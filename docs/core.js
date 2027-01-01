// 画面や保存に依存しない計算だけを置く（テスト対象）

export const LOADS = ['自重', '5kg×1', '5kg×2'];
export const MEAL_TYPES = ['朝', '昼', '夕', '間食'];

const ex = (id, name, category, kind, unit, sort) => ({ id, name, category, kind, unit, sort });
export const DEFAULT_EXERCISES = [
  ex('squat', 'スクワット', '下半身', '自重', 'reps', 10),
  ex('bulgarian', 'ブルガリアンスクワット', '下半身', '自重', 'reps', 20),
  ex('hiplift', 'ヒップリフト', '下半身', '自重', 'reps', 30),
  ex('goblet', 'ゴブレットスクワット', '下半身', 'ダンベル', 'reps', 40),
  ex('rdl', 'ルーマニアンデッドリフト', '下半身', 'ダンベル', 'reps', 50),
  ex('pushup', '腕立て伏せ', '胸・肩・腕', '自重', 'reps', 60),
  ex('floorpress', 'フロアプレス', '胸・肩・腕', 'ダンベル', 'reps', 70),
  ex('shoulderpress', 'ショルダープレス', '胸・肩・腕', 'ダンベル', 'reps', 80),
  ex('curl', 'カール', '胸・肩・腕', 'ダンベル', 'reps', 90),
  ex('row', 'ローイング', '背中', 'ダンベル', 'reps', 100),
  ex('plank', 'プランク', '体幹', '自重', 'seconds', 110),
];

const pad = (n) => String(n).padStart(2, '0');
export const dateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const timeStr = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const toUtc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const addDays = (s, n) => new Date(toUtc(s) + n * 86400000).toISOString().slice(0, 10);
export const daysBetween = (a, b) => Math.round((toUtc(b) - toUtc(a)) / 86400000);
export const dayLabel = (s) => {
  const d = new Date(toUtc(s));
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${'日月火水木金土'[d.getUTCDay()]})`;
};

export function mealTypeFor(time) {
  const h = Number(time.slice(0, 2));
  if (h >= 4 && h < 10) return '朝';
  if (h >= 11 && h < 15) return '昼';
  if (h >= 17 && h < 23) return '夕';
  return '間食';
}

export const round1 = (n) => Math.round(n * 10) / 10;

/** 入力欄の文字を数値にする。空欄は null、数字でなければ undefined */
export function parseNum(v) {
  const s = String(v ?? '').normalize('NFKC').trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function sumMeals(meals) {
  const t = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
  for (const m of meals) for (const k in t) t[k] += Number(m[k]) || 0;
  return { kcal: Math.round(t.kcal), protein: round1(t.protein), fat: round1(t.fat), carbs: round1(t.carbs) };
}

export function scaleItem(item, f) {
  return { ...item, kcal: Math.round((item.kcal || 0) * f), protein: round1((item.protein || 0) * f), fat: round1((item.fat || 0) * f), carbs: round1((item.carbs || 0) * f) };
}

/** 表示しているカロリーとPFCからの計算値が大きく違うか（酒類は除けないので目安） */
export function looksOff({ kcal, protein, fat, carbs }) {
  const calc = (protein || 0) * 4 + (fat || 0) * 9 + (carbs || 0) * 4;
  return Math.max(calc, kcal || 0) >= 80 && Math.abs(calc - (kcal || 0)) > 0.35 * Math.max(calc, kcal || 0);
}

const byTime = (a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''));

export const setsOn = (sets, exerciseId, date) =>
  sets.filter((s) => s.exercise_id === exerciseId && s.date === date).sort((a, b) => a.set_no - b.set_no);

/** 指定日より前で、その種目を最後にやった日のセット */
export function previousSets(sets, exerciseId, date) {
  const days = sets.filter((s) => s.exercise_id === exerciseId && s.date < date).map((s) => s.date).sort();
  return days.length ? setsOn(sets, exerciseId, days.at(-1)) : [];
}

/** 次のセットの初期値：前回の同じセット → 今日の直前セット → 前回の最後 → 既定値 */
export function nextSet(sets, exercise, date) {
  const today = setsOn(sets, exercise.id, date);
  const prev = previousSets(sets, exercise.id, date);
  const no = today.length ? today.at(-1).set_no + 1 : 1;
  const base = prev.find((s) => s.set_no === no) || today.at(-1) || prev.at(-1);
  return {
    set_no: no,
    load: (today.at(-1) || base)?.load || (exercise.kind === 'ダンベル' ? LOADS[2] : LOADS[0]),
    amount: base ? (exercise.unit === 'seconds' ? base.seconds : base.reps) || 0 : exercise.unit === 'seconds' ? 30 : 10,
  };
}

export const setText = (s) => (s.seconds ? `${s.seconds}秒` : `${s.reps ?? 0}回`);
export function setsSummary(sets) {
  if (!sets.length) return '';
  const loads = [...new Set(sets.map((s) => s.load))];
  return `${loads.join('・')}　${sets.map(setText).join(' / ')}`;
}

/** よく食べるもの：同じ名前と量をまとめ、回数が多く新しい順に返す */
export function frequentMeals(meals, limit = 12) {
  const map = new Map();
  for (const m of [...meals].sort(byTime)) {
    const key = `${m.name}|${m.amount || ''}`;
    map.set(key, { meal: m, count: (map.get(key)?.count || 0) + 1 });
  }
  return [...map.values()]
    .sort((a, b) => b.count - a.count || byTime(b.meal, a.meal)).slice(0, limit).map((x) => x.meal);
}

export const latest = (rows) => [...rows].sort(byTime).at(-1);

export function targets(settings, weight) {
  return {
    kcal: settings?.kcal || null,
    protein: settings?.protein || (weight ? Math.round(weight * 1.6) : null),
    steps: settings?.steps || null,
  };
}

/** from〜to の全日付に値を並べる。記録のない日は null（0とは区別する） */
export function dailySeries(from, to, valueOf) {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push({ date: d, value: valueOf(d) ?? null });
  return out;
}

export function decodeConnection(code) {
  try {
    const b64 = code.trim().replace(/-/g, '+').replace(/_/g, '/');
    const { u, t } = JSON.parse(atob(b64));
    if (!/^https:\/\/script\.google\.com\/macros\/.+\/exec$/.test(u) && !/^http:\/\/localhost:\d+\//.test(u)) return null;
    return t ? { url: u, token: t } : null;
  } catch { return null; }
}

/** サーバーから届いた記録を反映してよいか。未送信の変更は手元を優先する */
export const acceptRemote = (local) => !local || !local.dirty;
