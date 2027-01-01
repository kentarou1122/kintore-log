const model = document.querySelector('.stage svg');
model.id = 'model';

const el = (id) => document.getElementById(id),
  rad = Math.PI / 180;
let t = 0,
  run = !matchMedia('(prefers-reduced-motion: reduce)').matches,
  prev = performance.now();
function draw() {
  const s = (1 - Math.cos(2 * Math.PI * t)) / 2,
    a = 3 + 24 * s,
    b = 5 + 81 * s,
    c = 4 + 30 * s;
  const k = 181 + 92 * Math.sin(a * rad),
    j = 313 - 92 * Math.cos(a * rad),
    x = k - 96 * Math.sin(b * rad),
    y = j - 96 * Math.cos(b * rad),
    u = x + 77 * Math.sin(c * rad),
    v = y - 77 * Math.cos(c * rad);
  el('body').innerHTML = `
 <g transform="translate(181 313) rotate(${a})">
 <path d="M-7 2 Q-8 -22 -13 -45 Q-17 -65 -10 -93 L10 -93 Q13 -77 10 -53 L7 2Z"/>
 <path fill="white" d="M-9 -21L9 -21L7 1H-7Z"/></g>
 <path fill="#fff" d="M173 310Q181 314 190 309L203 317Q222 318 221 328H169Q168 318 173 310Z"/>
 <path d="M170 324H220M192 314L188 318M198 317L195 320" fill="none"/>
 <g transform="translate(${x} ${y}) rotate(-${b})">
 <path d="M-20 -3Q-19 40 -12 82Q-12 107 6 107Q17 106 14 86Q24 31 20 0Z"/>
 <path fill="#284654" d="M-24 -9L19 -8Q28 23 21 59L-19 59Q-24 25 -24 -9Z"/>
 <path fill="#fa765f" stroke="none" d="M6 6Q26 22 13 75Q3 67 1 42Z"/>
 </g>
 <g transform="translate(${x} ${y}) rotate(${c})">
 <path fill="#284654" d="M-19 -18Q-34 9 -18 19Q1 29 19 6L19 -16Z"/>
 <path fill="#fa765f" stroke="none" d="M-19 -10Q-31 12 -12 17Q1 19 5 5Q-2 -9 -19 -10"/>
 <path d="M-8 -74L-6 -98L9 -98L10 -74Z"/>
 <path fill="#3ab3a0" d="M-20 -10Q-16 -29 -22 -60Q-24 -81 -9 -85Q0 -77 10 -83Q25 -70 19 -51L17 -9Z"/>
 <path fill="#219584" stroke="none" d="M-18 -64Q-3 -36 10 -14L-16 -14Z"/></g>
 <g transform="translate(${u + 4 + 9 * s} ${v - 24 + 4 * s}) rotate(${s * 12})">
 <path d="M-11 3L-12 -10L12 -12L14 -3L18 3L14 5Q14 16 7 15L0 13"/>
 <path fill="#193842" d="M-10 10Q-21 0 -14 -14Q-8 -22 7 -18Q19 -20 16 -10Q13 -5 2 -8L-1 0Q-9 -5 -6 4Z"/>
 <circle cx="10" cy="0" r="1.4" stroke="none" fill="#193842"/></g>
 <g transform="translate(${u} ${v})">
 <path d="M-8 8L4 39Q9 48 18 41L39 5L28 1L13 24L7 4Z"/>
 <path fill="#3ab3a0" d="M-13 2Q-12 -12 0 -10Q10 -9 13 14L-7 20L-13 2"/>
 <g transform="translate(38 2)" fill="#294958"><rect x="-4" y="-11" width="8" height="22"/><rect x="-13" y="-19" width="26" height="11" rx="3"/><rect x="-13" y="10" width="26" height="11" rx="3"/></g>
 <path d="M24 8L25 -3Q25 -8 30 -7L42 -6Q46 -2 41 3L34 5L32 11"/>
 </g>`;
  el('phase').textContent =
    s < 0.02 ? '準備' : s > 0.98 ? 'しゃがんだ姿勢' : t < 0.5 ? '↓ しゃがむ' : '↑ 立ち上がる';
  el('cue').textContent =
    s < 0.02
      ? 'ダンベルは胸の近くに'
      : s > 0.98
        ? 'かかとは床につけたまま'
        : t < 0.5
          ? '息を吸いながら、お尻を後ろへ'
          : '息を吐きながら、床を押す';
  el('seek').value = Math.round(t * 1000);
  el('play').textContent = run ? 'Ⅱ 停止' : '▶ 再生';
  el('low').setAttribute('aria-pressed', !run && t === 0.5);
  el('up').setAttribute('aria-pressed', !run && (t === 0 || t === 1));
}
function stopAt(p) {
  t = p;
  run = false;
  draw();
}
el('play').onclick = () => {
  run = !run;
  draw();
};
el('up').onclick = () => stopAt(0);
el('low').onclick = () => stopAt(0.5);
el('seek').oninput = (e) => stopAt(e.target.value / 1000);
function tick(now) {
  if (run && el('model').isConnected && el('model').getClientRects().length) {
    t = (t + Math.min(60, now - prev) / 6000) % 1;
    draw();
  }
  prev = now;
  requestAnimationFrame(tick);
}
draw();
requestAnimationFrame(tick);
el('compare').innerHTML = [false, true]
  .map((bad) => {
    const knee = bad ? 64 : 34,
      col = bad ? '#b74c36' : '#107569';
    return `<div><b style="color:${col}">${bad ? '× 膝が内側に入る' : '○ 膝とつま先が同じ向き'}</b><svg viewBox="0 0 180 132"><rect x="51" y="10" width="78" height="33" rx="11" fill="#284654"/>${[0, 1].map((i) => `<g transform="translate(${180 * i} 0) scale(${1 - 2 * i} 1)" stroke-linecap="round" stroke-linejoin="round"><path d="M65 29L${knee} 52L35 108" fill="none" stroke="#284654" stroke-width="24"/><path d="M35 108L23 117" stroke="#284654" stroke-width="16"/><circle cx="${knee}" cy="52" r="9" fill="${col}" stroke="white" stroke-width="2"/><path d="M${knee} 65V123" stroke="${col}" stroke-dasharray="3 5" stroke-width="3"/></g>`).join('')}</svg></div>`;
  })
  .join('');
