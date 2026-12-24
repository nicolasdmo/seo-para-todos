// Buscador de oportunidades en los datos de Search Console. Todo se procesa en el navegador.
import { $, esc, norm, icon, css, fmt, pct, svg, onWidth, tip, scale, say } from '../kit.js?v=32e0e528';

// Datos de ejemplo (ficticios): consultas de la tienda de Sofía
const EXAMPLE = [
  ['velas del sur', 412, 905, 1.2], ['velas de soja', 58, 4100, 9.4], ['velas aromáticas', 31, 6900, 14.6], ['velas artesanales', 74, 2400, 3.2],
  ['velas de soja por mayor', 22, 610, 6.9], ['cómo hacer velas de soja', 19, 1800, 11.4], ['velas para regalar', 41, 1300, 7.6], ['velas en frasco', 96, 1100, 4.1],
  ['velas de masaje', 5, 980, 18.2], ['aromas para velas', 12, 1150, 12.3], ['mecha de madera para velas', 9, 720, 5.4], ['velas aromáticas precio', 27, 760, 8.6],
  ['velas de cumpleaños', 3, 2600, 27.4], ['vela de lavanda', 38, 540, 3.6], ['beneficios de las velas de soja', 14, 1400, 10.2], ['velas aromáticas para el hogar', 21, 880, 9.1],
  ['velas de soja o parafina', 33, 950, 5.8], ['difusor de aromas', 2, 3300, 31.5], ['velas grandes', 6, 640, 15.7], ['vela de vainilla', 17, 420, 6.2],
  ['velas aromáticas naturales', 25, 690, 8.1], ['velas para meditar', 8, 510, 13.9], ['set de velas aromáticas', 15, 560, 7.2], ['velas de soja en frasco de vidrio', 11, 260, 2.4],
];
const exampleText = () => `Consultas principales\tClics\tImpresiones\tCTR\tPosición\n${EXAMPLE.map(([q, c, i, p]) => `${q}\t${c}\t${i}\t${fmt((c / i) * 100, 2)} %\t${fmt(p, 1)}`).join('\n')}`;

// CTR esperado por posición (aproximado, promedio de estudios públicos; varía mucho según la búsqueda)
const CURVE = [27, 15, 11, 8, 6.5, 5, 4, 3.2, 2.7, 2.3];
function expected(p) {
  if (p <= 1) return CURVE[0];
  if (p <= 10) { const i = Math.floor(p) - 1, f = p - Math.floor(p); return CURVE[i] + ((CURVE[Math.min(i + 1, 9)] - CURVE[i]) * f); }
  if (p <= 11) return 2.3 - (p - 10) * 1.3;
  if (p <= 20) return 1 - ((p - 11) / 9) * 0.4;
  return 0.6;
}

function csvSplit(text, d) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === d) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell);
  rows.push(row);
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some(Boolean));
}
const int = (s) => Number(String(s).replace(/[^\d]/g, '')) || 0;
const dec = (s) => {
  let t = String(s).trim().replace(/%/g, '').trim();
  if (/,\d+$/.test(t)) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '');
  return Number(t) || 0;
};

function parse(text) {
  const clean = text.replace(/^﻿/, '').trim();
  if (!clean) return { rows: [], error: 'Pega tus datos o carga el ejemplo.' };
  const first = clean.split(/\r?\n/)[0];
  const d = ['\t', ';', ','].map((x) => [x, first.split(x).length]).sort((a, b) => b[1] - a[1])[0][0];
  const lines = csvSplit(clean, d);
  const head = lines[0].map((h) => norm(h));
  const find = (re) => head.findIndex((h) => re.test(h));
  const ix = { q: find(/consulta|query|busqueda|keyword|palabra/), c: find(/^(clics|clicks)/), i: find(/^(impresiones|impressions)/), p: find(/^(posicion|position)/) };
  if (Object.values(ix).some((v) => v < 0)) return { rows: [], error: 'No encontramos las columnas. Hacen falta: consulta, clics, impresiones y posición (como en el archivo «Consultas.csv» de Search Console).' };
  const rows = lines.slice(1).map((r) => {
    const c = int(r[ix.c]), i = int(r[ix.i]);
    return { q: r[ix.q] || '', c, i, ctr: i ? (c / i) * 100 : 0, p: dec(r[ix.p]) };
  }).filter((r) => r.q && r.i > 0 && r.p > 0);
  if (!rows.length) return { rows: [], error: 'No encontramos filas con datos válidos.' };
  return { rows };
}

export default function gsc(root) {
  css('gsc', `
  .gs-in { display: grid; gap: 10px; }
  .gs-in textarea { min-height: 130px; font-family: var(--mono); font-size: 13px; white-space: pre; }
  .gs-acts { gap: 8px; }
  .gs-file { position: relative; overflow: hidden; }
  .gs-file input { position: absolute; inset: 0; opacity: 0; cursor: pointer; min-height: 0; }
  .gs-src { font-size: 14px; color: var(--muted); margin: 0; }
  .gs-err { color: var(--red-ink); font-weight: 600; font-size: 15px; margin: 0; }
  .gs-ch { margin: 16px 0 6px; position: relative; }
  .gs-ch h4, .gs-list h4 { margin: 0 0 4px !important; font-size: 17px !important; }
  .gs-sub { margin: 0 0 6px; font-size: 14px; color: var(--ink-2); }
  .gs-plot { position: relative; border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule); padding: 6px 4px 0; }
  .gs-plot .zn { fill: color-mix(in srgb, var(--slate) 9%, transparent); }
  .gs-plot svg { display: block; width: 100%; }
  .gs-plot .ax { stroke: var(--ink-2); }
  .gs-plot .curve { fill: none; stroke: var(--ink-2); stroke-width: 2; stroke-dasharray: 5 4; }
  .gs-plot .pt { stroke: var(--bg); stroke-width: 2; fill-opacity: .92; }
  .gs-plot .pt.o { fill: var(--s2); } .gs-plot .pt.n { fill: var(--s1); }
  .gs-plot .pt.hi { stroke: var(--ink); stroke-width: 2.5; fill-opacity: 1; }
  .gs-plot .lab { font: 600 12px var(--sans); fill: var(--muted); }
  .gs-tog { margin: 4px 0 0; }
  .gs-list { margin-top: 22px; }
  .gs-list .tabla-wrap { margin: 8px 0 0; }
  .gs-list table { font-size: 14px; }
  .gs-list td:not(:first-child), .gs-list th:not(:first-child) { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .gs-list .none { font-size: 14.5px; color: var(--muted); margin: 6px 0 0; }
  .gs-act { display: flex; gap: 8px; align-items: flex-start; font-size: 14.5px; margin: 6px 0 0; color: var(--ink-2); }
  .gs-act .ico { color: var(--red); margin-top: 3px; flex: none; }
  `);

  root.innerHTML = `
  <div class="gs-in">
    <label for="gs-t">Pega aquí los datos de la pestaña «Consultas» (o sube el archivo CSV)</label>
    <textarea id="gs-t" spellcheck="false" wrap="off"></textarea>
    <div class="row gs-acts">
      <button type="button" class="btn btn-p btn-s" id="gs-go">${icon('search')}Analizar</button>
      <span class="btn btn-s gs-file">${icon('upload')}Subir CSV<input type="file" id="gs-f" accept=".csv,.tsv,.txt,text/csv" aria-label="Subir el archivo CSV de Search Console"></span>
      <button type="button" class="btn btn-s" id="gs-ex">${icon('doc')}Cargar el ejemplo</button>
    </div>
    <p class="gs-src" id="gs-src" aria-live="polite"></p>
  </div>
  <div id="gs-res"></div>
  <p class="ex">Tus datos se procesan solo en este navegador: no se envían ni se guardan. Para exportarlos: Search Console › Rendimiento › Exportar › Descargar CSV, y usa el archivo «Consultas.csv».</p>`;

  const ta = $('#gs-t', root), resEl = $('#gs-res', root), src = $('#gs-src', root);
  let rows = [], showTable = false, ro = null;

  function analyze(label) {
    const P = parse(ta.value);
    if (P.error) { resEl.innerHTML = `<p class="gs-err">${esc(P.error)}</p>`; rows = []; return; }
    rows = P.rows;
    src.textContent = label || `${rows.length} consultas analizadas.`;
    const tot = rows.reduce((a, r) => ({ c: a.c + r.c, i: a.i + r.i, pw: a.pw + r.p * r.i }), { c: 0, i: 0, pw: 0 });
    const A = rows.filter((r) => r.p <= 10 && r.i >= 100 && r.ctr < expected(r.p) * 0.6)
      .map((r) => ({ ...r, lost: Math.round(r.i * (expected(r.p) - r.ctr) / 100) })).sort((a, b) => b.lost - a.lost);
    const inA = new Set(A.map((r) => r.q));
    const B = rows.filter((r) => r.p >= 8 && r.p <= 20 && !inA.has(r.q)).sort((a, b) => b.i - a.i);
    const C = rows.filter((r) => r.p > 3 && r.p < 8 && !inA.has(r.q)).sort((a, b) => b.i - a.i);
    rows.forEach((r) => { r.o = inA.has(r.q); });

    const table = (list, cols, limit = 8) => `<div class="tabla-wrap"><table><thead><tr><th>Consulta</th>${cols.map((c) => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${list.slice(0, limit).map((r) => `<tr><td>${esc(r.q)}</td>${cols.map((c) => `<td>${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const colPos = ['Posición', (r) => fmt(r.p, 1)], colImp = ['Impresiones', (r) => fmt(r.i)], colCtr = ['CTR', (r) => pct(r.ctr)];
    resEl.innerHTML = `
      <div class="tiles">${[['Consultas', fmt(rows.length)], ['Clics', fmt(tot.c)], ['Impresiones', fmt(tot.i)], ['CTR medio', pct((tot.c / tot.i) * 100)], ['Posición media', fmt(tot.pw / tot.i, 1)]].map(([l, v]) => `<div class="tile"><p>${l}</p><strong>${v}</strong></div>`).join('')}</div>
      <div class="gs-ch"><h4>¿Cuántos clics consigue cada búsqueda?</h4><p class="gs-sub">Cada punto es una búsqueda. Por debajo de la línea consigue menos clics de lo normal para su posición; por encima, más. El tamaño indica las impresiones.</p>
        <div class="legend"><span><i class="dot" style="background:var(--s2)"></i>Títulos que no consiguen clics</span><span><i class="dot" style="background:var(--s1)"></i>Resto de búsquedas</span><span><i class="ln" style="background:var(--ink-2)"></i>Lo normal para su posición (aprox.)</span></div>
        <div class="gs-plot" id="gs-plot"></div>
        <button type="button" class="chip gs-tog" id="gs-tt" aria-expanded="${showTable}">${icon('listcheck')}${showTable ? 'Ocultar la tabla' : 'Ver los datos como tabla'}</button>
        <div id="gs-all" ${showTable ? '' : 'hidden'}>${table(rows.slice().sort((a, b) => b.i - a.i).slice(0, 200), [colPos, colImp, ['Clics', (r) => fmt(r.c)], colCtr], 200)}</div>
      </div>
      <div class="gs-list"><h4>Títulos que no consiguen clics</h4><p class="gs-sub">Estás en la primera página, pero te cliquean mucho menos de lo esperado.</p>
        ${A.length ? `${table(A, [colPos, colCtr, ['Esperado', (r) => `~${pct(expected(r.p))}`], ['Clics perdidos', (r) => `~${fmt(r.lost)}`]])}<p class="gs-act">${icon('pen')}<span>Reescribe el título y la descripción de esas páginas: que respondan a la búsqueda y den un motivo para hacer clic. Pruébalo en el simulador de resultados.</span></p>` : '<p class="none">No hay consultas con un CTR muy por debajo de lo normal. Bien.</p>'}</div>
      <div class="gs-list"><h4>A un empujón de la primera página</h4><p class="gs-sub">Posiciones de 8 a 20: un pequeño salto multiplica los clics.</p>
        ${B.length ? `${table(B, [colPos, colImp, colCtr])}<p class="gs-act">${icon('trend')}<span>Mejora el contenido (respuesta más completa, datos al día) y súmale enlaces internos desde tus páginas más fuertes.</span></p>` : '<p class="none">No hay consultas entre las posiciones 8 y 20.</p>'}</div>
      <div class="gs-list"><h4>Cerca del podio</h4><p class="gs-sub">Posiciones de 4 a 7: el top 3 se lleva la mayoría de los clics.</p>
        ${C.length ? `${table(C, [colPos, colImp, colCtr])}<p class="gs-act">${icon('target')}<span>Mira qué ofrecen los tres primeros resultados que tú no, y actualiza la página.</span></p>` : '<p class="none">No hay consultas entre las posiciones 4 y 7.</p>'}</div>`;
    $('#gs-tt', resEl).addEventListener('click', () => { showTable = !showTable; analyze(src.textContent); });
    ro?.disconnect();
    ro = onWidth($('#gs-plot', resEl), draw);
  }

  function draw(w) {
    const box = $('#gs-plot', resEl);
    if (!box) return;
    const h = Math.round(Math.min(380, Math.max(280, w * 0.5)));
    const m = { t: 30, r: 16, b: 46, l: 54 };
    const maxP = Math.min(40, Math.max(20, Math.ceil(Math.max(...rows.map((r) => r.p)) / 5) * 5));
    const Y_MAX = 220; // los puntos por encima se dibujan como triángulos en el borde
    const x = scale(1, maxP, m.l, w - m.r), y = scale(0, Y_MAX, h - m.b, m.t);
    const maxI = Math.max(...rows.map((r) => r.i));
    const rad = (i) => 4 + 6 * Math.sqrt(i / maxI);
    const nLow = rows.filter((r) => r.o).length;
    box.replaceChildren();
    const s = svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'chart', role: 'img', 'aria-label': `Gráfico de ${rows.length} búsquedas: la posición en el eje horizontal y los clics comparados con lo normal para esa posición en el vertical. ${nLow} están muy por debajo de lo normal.` }, box);
    const x0 = x(3.5), x1 = x(Math.min(maxP, 20.5));
    svg('rect', { class: 'zn', x: x0, y: m.t, width: x1 - x0, height: h - m.b - m.t }, s);
    svg('text', { class: 'lab', x: (x0 + x1) / 2, y: m.t - 10, 'text-anchor': 'middle' }, s).textContent = 'Zona de oportunidad: puestos 4 a 20';
    const g = svg('g', { class: 'grid' }, s);
    for (const t of [0, 50, 100, 150, 200]) {
      svg('line', { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t) }, g);
      svg('text', { x: m.l - 8, y: y(t) + 4, 'text-anchor': 'end' }, s).textContent = `${t} %`;
    }
    for (const t of [1, 5, 10, 15, 20, 25, 30, 35, 40].filter((v) => v <= maxP)) svg('text', { x: x(t), y: h - m.b + 18, 'text-anchor': 'middle' }, s).textContent = t;
    svg('text', { x: (m.l + w - m.r) / 2, y: h - 6, 'text-anchor': 'middle' }, s).textContent = 'Posición media (1 es el primer resultado)';
    svg('line', { class: 'ax', x1: m.l, x2: w - m.r, y1: y(0), y2: y(0) }, s);
    svg('line', { class: 'curve', x1: m.l, x2: w - m.r, y1: y(100), y2: y(100) }, s);
    svg('text', { class: 'lab', x: w - m.r - 4, y: y(100) - 7, 'text-anchor': 'end' }, s).textContent = 'Lo normal';
    const tri = (cx, cy, r) => `M${cx.toFixed(1)} ${(cy - r).toFixed(1)}L${(cx + r).toFixed(1)} ${(cy + r * 0.8).toFixed(1)}L${(cx - r).toFixed(1)} ${(cy + r * 0.8).toFixed(1)}Z`;
    const pts = rows.map((r) => {
      const idx = (r.ctr / expected(r.p)) * 100, rr = rad(r.i);
      return { r, idx, rr, up: idx > Y_MAX, cx: x(Math.min(r.p, maxP)), cy: idx > Y_MAX ? m.t + rr : y(idx) };
    });
    const order = pts.slice().sort((a, b) => (Number(a.r.o) - Number(b.r.o)) || (b.rr - a.rr));
    const els = new Map();
    for (const p of order) {
      const cls = `pt ${p.r.o ? 'o' : 'n'}`;
      els.set(p, p.up ? svg('path', { class: cls, d: tri(p.cx, p.cy, p.rr + 1) }, s) : svg('circle', { class: cls, cx: p.cx.toFixed(1), cy: p.cy.toFixed(1), r: p.rr.toFixed(1) }, s));
    }
    let hi = null;
    const near = (mx, my) => {
      let best = null, bd = Infinity;
      for (const p of pts) { const dd = Math.hypot(p.cx - mx, p.cy - my) - p.rr; if (dd < bd) { bd = dd; best = p; } }
      return bd <= 18 ? best : null;
    };
    const show = (p, cx, cy) => {
      if (hi && hi !== p) els.get(hi).classList.remove('hi');
      hi = p;
      if (!p) { tip.hide(); return; }
      const el = els.get(p);
      el.classList.add('hi');
      el.parentNode.append(el);
      tip.show(`<b>${esc(p.r.q)}</b>Posición ${fmt(p.r.p, 1)} · CTR ${pct(p.r.ctr)}<br>Lo normal en esa posición: ~${pct(expected(p.r.p))}<br>Consigue el ${fmt(Math.round(p.idx))} % de lo normal<br>${fmt(p.r.i)} impresiones · ${fmt(p.r.c)} clics`, cx, cy);
    };
    const onPtr = (e) => {
      const b = s.getBoundingClientRect();
      show(near(e.clientX - b.left, e.clientY - b.top), e.clientX, e.clientY);
    };
    s.addEventListener('pointermove', onPtr);
    s.addEventListener('pointerdown', onPtr);
    s.addEventListener('pointerleave', () => show(null));
  }

  $('#gs-go', root).addEventListener('click', () => analyze());
  $('#gs-ex', root).addEventListener('click', () => { ta.value = exampleText(); analyze('Datos de ejemplo (ficticios): la tienda de velas de Sofía.'); });
  $('#gs-f', root).addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5e6) { say(src, 'El archivo es demasiado grande (más de 5 MB).'); return; }
    const rd = new FileReader();
    rd.onload = () => { ta.value = String(rd.result); analyze(`Archivo «${f.name}» analizado.`); };
    rd.readAsText(f);
    e.target.value = '';
  });
  ta.value = exampleText();
  analyze('Datos de ejemplo (ficticios): la tienda de velas de Sofía.');
}
