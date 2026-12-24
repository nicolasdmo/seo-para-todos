// Lector de la curva de retención: elige o dibuja una curva y te marco las caídas, los picos y el final.
import { $, $$, esc, icon, store, css, fmt, svg, onWidth, tip, clamp, say } from '../kit.js?v=32e0e528';

const N = 101; // un punto por cada 1 % del video
const curve = (fn) => Array.from({ length: N }, (_, i) => +clamp(fn(i / 100), 0, 130).toFixed(1));
function shape({ early = 24, t1 = 0.05, slope = 30, end = 6, endAt = 0.93, cliffs = [], bumps = [] }) {
  return curve((x) => {
    let v = 100 - early * (1 - Math.exp(-x / (t1 / 3))) - slope * x;
    if (x > endAt) v -= end * ((x - endAt) / (1 - endAt)) ** 1.4;
    for (const c of cliffs) v -= c.h / (1 + Math.exp(-(x - c.x) / c.w));
    for (const b of bumps) v += b.h * Math.exp(-(((x - b.x) / b.w) ** 2));
    return v;
  });
}
const PRESETS = {
  sana: { n: 'Video que retiene', d: () => shape({}) },
  intro: { n: 'Intro que espanta', d: () => shape({ early: 58, t1: 0.07, slope: 18 }) },
  bache: { n: 'Bache a mitad', d: () => shape({ cliffs: [{ x: 0.47, h: 15, w: 0.007 }] }) },
  pico: { n: 'Con un pico', d: () => shape({ bumps: [{ x: 0.63, h: 9, w: 0.022 }] }) },
  final: { n: 'Final eterno', d: () => shape({ end: 22, endAt: 0.8 }) },
};
const mmss = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`; };
const parseDur = (t) => {
  const p = String(t).trim().split(':').map(Number);
  if (p.some((x) => !Number.isFinite(x))) return null;
  const s = p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p.length === 2 ? p[0] * 60 + p[1] : p[0] * 60;
  return s >= 20 && s <= 4 * 3600 ? s : null;
};

function analyze(d, dur) {
  const at = (sec) => { const p = clamp(sec / dur, 0, 1) * 100, i = Math.floor(p), f = p - i; return i >= 100 ? d[100] : d[i] * (1 - f) + d[i + 1] * f; };
  let area = 0;
  for (let i = 0; i < 100; i++) area += (d[i] + d[i + 1]) / 2;
  const avg = area / 100;
  const r30 = at(30);
  const startI = Math.max(3, Math.ceil((30 / dur) * 100));
  const W = 3;
  const win = [];
  for (let i = 0; i + W <= 100; i++) win.push({ i, v: d[i] - d[i + W] });
  const mid = win.filter((w) => w.i >= startI && w.i <= 88).map((w) => w.v).sort((a, b) => a - b);
  const base = mid.length ? mid[Math.floor(mid.length / 2)] : 0;
  const thr = Math.max(4, base * 3 + 2);
  const drops = [];
  for (const w of win) {
    if (w.i < startI || w.i >= 89 || w.v < thr) continue;
    const last = drops[drops.length - 1];
    if (last && w.i <= last.to + 1) last.to = w.i; else drops.push({ from: w.i, to: w.i });
  }
  drops.forEach((s) => { s.h = d[s.from] - d[Math.min(100, s.to + W)]; s.at = s.from + Math.round((s.to + W - s.from) / 2); });
  const spikes = [];
  for (let i = 4; i <= 96; i++) {
    const nb = (d[i - 4] + d[i - 3] + d[i + 3] + d[i + 4]) / 4;
    if (d[i] - nb > 3 && d[i] >= d[i - 1] && d[i] >= d[i + 1]) {
      const last = spikes[spikes.length - 1];
      if (last && i - last.i <= 4) { if (d[i] - nb > last.h) Object.assign(last, { i, h: d[i] - nb }); } else spikes.push({ i, h: d[i] - nb });
    }
  }
  const top = spikes.sort((a, b) => b.h - a.h).slice(0, 2).sort((a, b) => a.i - b.i);
  // La bajada que sigue a un pico no es una caída: es la vuelta a lo normal
  const real = drops.filter((x) => !top.some((sp) => x.from >= sp.i - 2 && x.from <= sp.i + 6));
  return { avg, r30, intro: d[0] - r30, end: d[90] - d[100], drops: real.sort((a, b) => b.h - a.h).slice(0, 3).sort((a, b) => a.from - b.from), spikes: top };
}

export default function retencion(root) {
  css('retencion', `
  .rt-pre { margin-bottom: 14px; gap: 8px; }
  .rt-l { font-size: 14px; color: var(--muted); margin-right: 4px; }
  .rt-top { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 10px 16px; margin-bottom: 4px; }
  .rt-top .fld { margin: 0; }
  .rt-top input { width: 120px; }
  .rt-draw[aria-pressed="true"] { background: var(--red); border-color: var(--red); color: var(--on-red); }
  .rt-hint { font-size: 13.5px; color: var(--muted); margin: 8px 0 0; min-height: 1.4em; }
  .rt-plot { position: relative; margin-top: 6px; user-select: none; -webkit-user-select: none; }
  .rt-plot svg { display: block; width: 100%; }
  .rt-plot.draw svg { touch-action: none; cursor: crosshair; }
  .rt-plot .ar { fill: var(--s1); opacity: .14; }
  .rt-plot .ln { fill: none; stroke: var(--s1); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .rt-plot .ax { stroke: var(--ink-2); }
  .rt-plot .cx { stroke: var(--ink-2); stroke-width: 1; stroke-dasharray: 3 4; }
  .rt-plot .dot { fill: var(--s1); stroke: var(--bg); stroke-width: 2; }
  .rt-plot .mk circle { stroke: var(--bg); stroke-width: 2; }
  .rt-plot .mk.p circle { fill: var(--red); } .rt-plot .mk.s circle { fill: var(--slate); }
  .rt-plot .mk text { fill: #fff; font: 700 11.5px var(--sans); text-anchor: middle; }
  .rt-plot .zone { fill: var(--ink); opacity: .045; }
  .rt-plot .zl { font-size: 11.5px; fill: var(--muted); }
  ol.rt-list { list-style: none; margin: 16px 0 0; padding: 0; display: grid; gap: 10px; }
  ol.rt-list > li { display: grid; grid-template-columns: 26px minmax(0, 1fr); gap: 10px; font-size: 15px; max-width: none !important; margin: 0 !important; }
  .rt-n { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font: 700 12px/1 var(--sans); color: #fff; background: var(--slate); margin-top: 1px; }
  .rt-n.p { background: var(--red); color: var(--on-red); }
  .rt-n.ok { background: var(--rule-2); color: var(--ink); }
  .rt-list b { font-weight: 650; }
  .rt-tg { margin-top: 14px; }
  .rt-tbl { margin-top: 10px; }
  .rt-tbl td:not(:first-child), .rt-tbl th:not(:first-child) { text-align: right; font-variant-numeric: tabular-nums; }
  `);

  const saved = store.get('herr-retencion', null);
  const st = { preset: 'intro', dur: 480, d: PRESETS.intro.d(), ...(saved || {}) };
  if (!Array.isArray(st.d) || st.d.length !== N) st.d = PRESETS.intro.d();
  let drawing = false, drawMode = false, lastI = null, width = 0, table = false;
  let geo = null;

  root.innerHTML = `
  <div class="row rt-pre" role="group" aria-label="Elegir una curva de ejemplo"><span class="rt-l">Ejemplos:</span>${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="chip" data-p="${k}">${esc(p.n)}</button>`).join('')}</div>
  <div class="rt-top">
    <div class="fld"><label for="rt-dur">Duración del video</label><input id="rt-dur" inputmode="numeric" autocomplete="off" placeholder="8:00"></div>
    <button type="button" class="btn btn-s rt-draw" id="rt-draw" aria-pressed="false">${icon('pen')}<span>Dibujar mi curva</span></button>
  </div>
  <p class="rt-hint" id="rt-hint">Pasa el mouse (o toca) sobre el gráfico para ver cuánta gente sigue mirando en cada momento.</p>
  <div class="tiles" id="rt-t"></div>
  <div class="legend"><span><i class="ln" style="background:var(--s1)"></i>Público que sigue mirando</span><span><i class="dot" style="background:var(--red)"></i>Caída para revisar</span><span><i class="dot" style="background:var(--slate)"></i>Pico</span></div>
  <div class="rt-plot" id="rt-plot"></div>
  <ol class="rt-list" id="rt-list" aria-live="polite"></ol>
  <button type="button" class="chip rt-tg" id="rt-tb" aria-expanded="false">${icon('listcheck')}<span>Ver los datos como tabla</span></button>
  <div class="tabla-wrap rt-tbl" id="rt-tbl" hidden></div>
  <p class="ex">Curvas de ejemplo, con forma parecida a la de la pestaña «Interacción» de YouTube Studio. Los umbrales son orientativos: compara siempre con lo típico de tu canal, que Studio muestra en el mismo gráfico.</p>`;

  const plot = $('#rt-plot', root), durI = $('#rt-dur', root);
  durI.value = mmss(st.dur);

  function draw() {
    const w = width || plot.clientWidth || 600, h = Math.round(clamp(w * 0.46, 230, 320));
    const m = { t: 14, r: 14, b: 34, l: 46 };
    const yMax = Math.max(100, Math.ceil(Math.max(...st.d) / 10) * 10);
    const X = (i) => m.l + (i / 100) * (w - m.l - m.r), Y = (v) => m.t + (1 - v / yMax) * (h - m.t - m.b);
    geo = { w, h, m, yMax, X, Y };
    plot.replaceChildren();
    const A = analyze(st.d, st.dur);
    const s = svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'chart', role: 'img', 'aria-label': `Curva de retención: a los 30 segundos sigue mirando el ${fmt(A.r30)} % y al final el ${fmt(st.d[100])} %. En promedio se ve el ${fmt(A.avg)} % del video.` }, plot);
    const g = svg('g', { class: 'grid' }, s);
    for (const t of [0, 25, 50, 75, 100]) {
      svg('line', { x1: m.l, x2: w - m.r, y1: Y(t), y2: Y(t) }, g);
      svg('text', { x: m.l - 8, y: Y(t) + 4, 'text-anchor': 'end' }, s).textContent = `${t} %`;
    }
    const z = Math.min(100, (30 / st.dur) * 100);
    svg('rect', { class: 'zone', x: X(0), y: m.t, width: X(z) - X(0), height: h - m.t - m.b }, s);
    if (X(z) - X(0) > 34) svg('text', { class: 'zl', x: X(0) + 6, y: m.t + 14 }, s).textContent = '30 s';
    for (const p of [0, 25, 50, 75, 100]) {
      if (w < 380 && (p === 25 || p === 75)) continue;
      svg('text', { x: X(p), y: h - m.b + 20, 'text-anchor': p === 0 ? 'start' : p === 100 ? 'end' : 'middle' }, s).textContent = mmss((p / 100) * st.dur);
    }
    const pts = st.d.map((v, i) => `${X(i).toFixed(1)} ${Y(v).toFixed(1)}`);
    svg('path', { class: 'ar', d: `M${X(0)} ${Y(0)}L${pts.join('L')}L${X(100)} ${Y(0)}Z` }, s);
    svg('path', { class: 'ln', d: `M${pts.join('L')}` }, s);
    svg('line', { class: 'ax', x1: m.l, x2: w - m.r, y1: Y(0), y2: Y(0) }, s);
    // Marcas numeradas: las mismas que la lista
    let k = 0;
    const marks = [];
    if (A.intro > 30) marks.push({ i: Math.max(1, Math.round(z / 2)), t: 'p' });
    A.drops.forEach((x) => marks.push({ i: x.at, t: 'p' }));
    A.spikes.forEach((x) => marks.push({ i: x.i, t: 's' }));
    if (A.end > 12) marks.push({ i: 95, t: 'p' });
    marks.sort((a, b) => a.i - b.i).forEach((mk) => {
      mk.n = ++k;
      const gm = svg('g', { class: `mk ${mk.t}` }, s);
      const cy = Y(st.d[mk.i]) - (mk.t === 's' ? 14 : -14);
      svg('circle', { cx: X(mk.i), cy: clamp(cy, m.t + 10, h - m.b - 10), r: 10 }, gm);
      svg('text', { x: X(mk.i), y: clamp(cy, m.t + 10, h - m.b - 10) + 4 }, gm).textContent = mk.n;
    });
    const cx = svg('line', { class: 'cx', y1: m.t, y2: h - m.b, x1: 0, x2: 0, visibility: 'hidden' }, s);
    const dot = svg('circle', { class: 'dot', r: 5, cx: 0, cy: 0, visibility: 'hidden' }, s);
    s.addEventListener('pointerdown', (e) => {
      if (!drawMode) { hover(e, cx, dot); return; }
      drawing = true; lastI = null; s.setPointerCapture(e.pointerId); paint(e);
    });
    s.addEventListener('pointermove', (e) => { if (drawing) paint(e); else hover(e, cx, dot); });
    s.addEventListener('pointerup', () => { if (drawing) { drawing = false; st.preset = ''; render(); } });
    s.addEventListener('pointerleave', () => { if (!drawing) { tip.hide(); cx.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); } });
    return { A, marks };
  }

  function idx(e) {
    const r = plot.querySelector('svg').getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * geo.w, y = ((e.clientY - r.top) / r.height) * geo.h;
    const i = Math.round(clamp((x - geo.m.l) / (geo.w - geo.m.l - geo.m.r), 0, 1) * 100);
    const v = clamp((1 - (y - geo.m.t) / (geo.h - geo.m.t - geo.m.b)) * geo.yMax, 0, 120);
    return { i, v };
  }
  function hover(e, cx, dot) {
    const { i } = idx(e);
    const X = geo.X(i);
    cx.setAttribute('x1', X); cx.setAttribute('x2', X); cx.setAttribute('visibility', 'visible'); dot.setAttribute('visibility', drawMode ? 'hidden' : 'visible');
    dot.setAttribute('cx', X); dot.setAttribute('cy', geo.Y(st.d[i]));
    tip.show(`<b>${mmss((i / 100) * st.dur)}</b>Sigue mirando el ${fmt(st.d[i])} %`, e.clientX, e.clientY);
  }
  function paint(e) {
    const { i, v } = idx(e);
    if (lastI === null) st.d[i] = +v.toFixed(1);
    else {
      const a = Math.min(lastI, i), b = Math.max(lastI, i), va = lastI < i ? st.d[lastI] : v, vb = lastI < i ? v : st.d[lastI];
      for (let j = a; j <= b; j++) st.d[j] = +(va + ((vb - va) * (j - a)) / Math.max(1, b - a)).toFixed(1);
    }
    lastI = i;
    const pts = st.d.map((val, j) => `${geo.X(j).toFixed(1)} ${geo.Y(val).toFixed(1)}`);
    $('.ln', plot).setAttribute('d', `M${pts.join('L')}`);
    $('.ar', plot).setAttribute('d', `M${geo.X(0)} ${geo.Y(0)}L${pts.join('L')}L${geo.X(100)} ${geo.Y(0)}Z`);
  }

  function render() {
    const { A, marks } = draw();
    const fin = st.d[100];
    $('#rt-t', root).innerHTML = [['Porcentaje medio visto', `${fmt(A.avg)} %`], ['Duración media', mmss((A.avg / 100) * st.dur)], ['Siguen a los 30 s', `${fmt(A.r30)} %`], ['Llegan al final', `${fmt(fin)} %`]]
      .map(([l, v]) => `<div class="tile"><p>${l}</p><strong>${v}</strong></div>`).join('');
    const by = (i) => marks.find((mk) => mk.i === i)?.n;
    const items = [];
    const z = Math.max(1, Math.round(Math.min(100, (30 / st.dur) * 100) / 2));
    if (A.intro > 45) items.push(['p', by(z), `<b>El arranque espanta.</b> En los primeros 30 segundos se va el ${fmt(A.intro)} % del público. Lo más común es que la intro no confirme lo que prometen el título y la miniatura: ve directo al punto.`]);
    else if (A.intro > 30) items.push(['p', by(z), `<b>Se pierde bastante gente al empezar</b> (${fmt(A.intro)} % en 30 segundos). Revisa que los primeros segundos vayan a lo prometido, sin saludos largos.`]);
    else items.push(['ok', '', `<b>El arranque retiene bien:</b> la gente confirma que el video es lo que buscaba.`]);
    A.drops.forEach((x) => items.push(['p', by(x.at), `<b>${mmss((x.at / 100) * st.dur)}: se va el ${fmt(x.h)} % de golpe.</b> Mira qué pasa ahí: una pausa, una explicación larga, un cambio de tema o un «bueno, para terminar».`]));
    A.spikes.forEach((x) => items.push(['s', by(x.i), `<b>${mmss((x.i / 100) * st.dur)}: un pico.</b> La gente vuelve a ver esa parte. Puede ser lo más valioso (úsalo para una miniatura o un Short) o algo que no se entendió.`]));
    if (A.end > 12) items.push(['p', by(95), `<b>El cierre es largo:</b> en el último tramo se va el ${fmt(A.end)} %. Cuando el video «suena a despedida», la gente se va. Termina con lo prometido y pasa directo a la pantalla final.`]);
    else items.push(['ok', '', '<b>El final no espanta:</b> más gente llega a ver tu pantalla final.']);
    if (!A.drops.length && !A.spikes.length) items.push(['ok', '', '<b>Sin caídas bruscas en el medio:</b> el ritmo acompaña.']);
    if (st.d[0] > 100) items.push(['s', '', 'La curva empieza arriba del 100 %: hay gente que vuelve a ver el comienzo.']);
    $('#rt-list', root).innerHTML = items.map(([c, n, t]) => `<li><span class="rt-n ${c === 'p' ? 'p' : c === 'ok' ? 'ok' : ''}" aria-hidden="true">${n || (c === 'ok' ? '✓' : 'i')}</span><span>${t}</span></li>`).join('');
    $('#rt-tbl', root).innerHTML = `<table><thead><tr><th>Momento</th><th>Parte del video</th><th>Sigue mirando</th></tr></thead><tbody>${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((p) => `<tr><td>${mmss((p / 100) * st.dur)}</td><td>${p} %</td><td>${fmt(st.d[p])} %</td></tr>`).join('')}</tbody></table>`;
    $$('[data-p]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === st.preset)));
    store.set('herr-retencion', st);
  }

  $$('[data-p]', root).forEach((b) => b.addEventListener('click', () => { st.preset = b.dataset.p; st.d = PRESETS[b.dataset.p].d(); render(); }));
  durI.addEventListener('change', () => {
    const s = parseDur(durI.value);
    if (s === null) { durI.value = mmss(st.dur); say($('#rt-hint', root), 'Escribe la duración como minutos y segundos, por ejemplo 8:30 (entre 20 segundos y 4 horas).'); return; }
    st.dur = s; durI.value = mmss(s); render();
  });
  const dbtn = $('#rt-draw', root);
  dbtn.addEventListener('click', () => {
    drawMode = !drawMode;
    dbtn.setAttribute('aria-pressed', String(drawMode));
    dbtn.lastChild.textContent = drawMode ? 'Listo' : 'Dibujar mi curva';
    plot.classList.toggle('draw', drawMode);
    $('#rt-hint', root).textContent = drawMode ? 'Arrastra sobre el gráfico, de izquierda a derecha, para copiar la forma de la curva de tu video. Al soltar, la analizo.' : 'Pasa el mouse (o toca) sobre el gráfico para ver cuánta gente sigue mirando en cada momento.';
  });
  $('#rt-tb', root).addEventListener('click', (e) => {
    table = !table;
    $('#rt-tbl', root).hidden = !table;
    e.currentTarget.setAttribute('aria-expanded', String(table));
    e.currentTarget.lastChild.textContent = table ? 'Ocultar la tabla' : 'Ver los datos como tabla';
  });
  onWidth(plot, (w) => { width = w; if (!drawing) render(); });
  render();
}
