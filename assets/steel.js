// Telly's brushed steel, ported from Design.swift: seeded streaks per key, counter-rotating glints,
// machining rings, and a light that follows scroll (or the pointer) the way the app follows tilt.
(() => {
  const STOPS = {"main": [[["#e4e7ea", 0], ["#d2d6db", 19.38], ["#b4b9bf", 47.05], ["#7e848c", 84.35], ["#d6dadf", 178.67], ["#eef1f4", 197.85], ["#c9cdd3", 217.04], ["#a9aeb5", 266.82], ["#878d95", 277.91], ["#dde1e6", 329.18], ["#f7f8fa", 354.28], ["#e4e7ea", 360]], [["#e4e7ea", 0], ["#d2d6db", 20.19], ["#b4b9bf", 65.16], ["#7e848c", 85.98], ["#d6dadf", 140.68], ["#eef1f4", 163.73], ["#c9cdd3", 186.77], ["#a9aeb5", 218.92], ["#878d95", 250.68], ["#dde1e6", 326.7], ["#f7f8fa", 353.44], ["#e4e7ea", 360]], [["#e4e7ea", 0], ["#d2d6db", 6.99], ["#b4b9bf", 53.26], ["#7e848c", 79.6], ["#d6dadf", 158.69], ["#eef1f4", 185.6], ["#c9cdd3", 212.51], ["#878d95", 251.46], ["#a9aeb5", 257.02], ["#dde1e6", 338.22], ["#f7f8fa", 352.6], ["#e4e7ea", 360]], [["#e4e7ea", 0], ["#d2d6db", 7.8], ["#b4b9bf", 41.37], ["#7e848c", 109.23], ["#d6dadf", 194.71], ["#eef1f4", 207.47], ["#c9cdd3", 220.24], ["#a9aeb5", 265.12], ["#878d95", 288.23], ["#dde1e6", 335.74], ["#f7f8fa", 351.77], ["#e4e7ea", 360]]], "glints": [[[0, 26.55], [0.612, 40.89], [0, 55.23], [0, 103.92], [0.886, 120.45], [0, 136.99], [0, 285.52], [0.574, 302.44], [0, 319.36]], [[0, 0], [0.634, 4.73], [0, 16.77], [0, 159.56], [0.824, 171.75], [0, 183.94], [0, 274.55], [0.712, 290.85], [0, 307.15]], [[0, 30.83], [0.656, 40.57], [0, 50.31], [0, 132.4], [0.762, 151.04], [0, 169.69], [0, 263.58], [0.85, 279.27], [0, 294.95]], [[0, 0], [0.678, 4.41], [0, 22.65], [0, 116.03], [0.699, 130.33], [0, 144.64], [0, 252.62], [0.638, 267.68], [0, 282.75]]]}
;
  const PHASE = [0, 52, -38, 21];
  const GAIN = [1, 0.62, 0.84, 0.73];
  const band = document.querySelector('.steel-band');
  if (!band) return;
  const keys = [...band.querySelectorAll('.steel')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const conic = (stops) => `conic-gradient(from 90deg, ${stops.map(([c, d]) => `${c} ${d}deg`).join(', ')})`;
  const glint = (stops) => `conic-gradient(from 90deg, ${stops.map(([o, d]) => `rgba(255,255,255,${o}) ${d}deg`).join(', ')})`;

  // Concentric machining marks, seeded per key like the app's Canvas, so they never shimmer.
  function rings(canvas, v) {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const size = canvas.clientWidth * dpr;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const M = (1n << 64n) - 1n;
    let seed = (0x9E3779B97F4A7C15n + BigInt(v) * 0x2545F4914F6CDD1Dn) & M;
    const c = size / 2;
    ctx.lineWidth = 0.6 * dpr;
    for (let r = dpr; r < c; r += 0.9 * dpr) {
      seed = (seed * 6364136223846793005n + 1442695040888963407n) & M;
      const x = Number(seed >> 33n) / 2 ** 31;
      const a = 0.025 + 0.06 * Math.abs(x - 0.5) * 2;
      ctx.strokeStyle = x > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
      ctx.beginPath(); ctx.arc(c, c, r, 0, Math.PI * 2); ctx.stroke();
    }
  }

  keys.forEach((key) => {
    const v = Number(key.dataset.variant);
    key.querySelector('.s-main').style.background = conic(STOPS.main[v]);
    key.querySelector('.s-glint').style.background = glint(STOPS.glints[v]);
    rings(key.querySelector('canvas'), v);
  });

  // tx, ty play the part of the phone's tilt, from -1 to 1.
  let tx = 0, ty = 0, px = 0, py = 0, queued = false;
  function paint() {
    queued = false;
    keys.forEach((key) => {
      const v = Number(key.dataset.variant) % 4;
      const x = tx + px, y = ty + py;
      const a = PHASE[v] + (x * 55 + y * 20) * GAIN[v] * (v % 2 === 0 ? 1 : -0.8) + (key.classList.contains('is-down') ? 14 : 0);
      key.style.setProperty('--a', `${a}deg`);
      key.style.setProperty('--g', `${-a * 0.55 + v * 37}deg`);
      key.style.setProperty('--sx', `${32 - x * 22 * GAIN[v]}%`);
      key.style.setProperty('--sy', `${26 - y * 18 * GAIN[v]}%`);
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };

  if (!still) {
    addEventListener('scroll', () => {
      const r = band.getBoundingClientRect();
      const t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      tx = Math.max(-1.6, Math.min(1.6, t * 2.4));
      ty = Math.max(-1, Math.min(1, t * 1.2));
      queue();
    }, { passive: true });
    band.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = band.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width - 0.5) * 1.6;
      py = ((e.clientY - r.top) / r.height - 0.5) * 1.2;
      queue();
    });
    band.addEventListener('pointerleave', () => { px = py = 0; queue(); });
  }

  // Press: down on touch, held a moment so a quick tap still shows the travel, then a springy release.
  keys.forEach((key) => {
    let at = 0;
    const down = () => { at = performance.now(); key.classList.add('is-down'); queue(); };
    const up = () => {
      const wait = Math.max(0, 120 - (performance.now() - at));
      setTimeout(() => { key.classList.remove('is-down'); queue(); }, wait);
    };
    key.addEventListener('pointerdown', down);
    key.addEventListener('pointerup', up);
    key.addEventListener('pointerleave', () => key.classList.contains('is-down') && up());
    key.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) down(); });
    key.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') up(); });
  });

  paint();
  dispatchEvent(new Event('scroll'));
})();
