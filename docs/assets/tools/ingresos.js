// Calculadora de ingresos: afiliados + publicidad, proyectados a 12 meses.
import { $, esc, icon, store, css, fmt, usd, svg, onWidth, tip, scale, niceTicks } from '../kit.js?v=32e0e528';

const FIELDS = [
  ['visitas', 'Visitas al mes, hoy', 5000, 0, 200000, 100, ''],
  ['crec', 'Crecimiento mensual de las visitas', 10, 0, 40, 1, '%'],
  ['ctr', 'Visitas que hacen clic en un enlace de afiliado', 8, 0, 40, 0.5, '%'],
  ['conv', 'De esos clics, cuántos terminan en compra', 4, 0, 20, 0.5, '%'],
  ['com', 'Comisión media por venta', 3.5, 0, 50, 0.5, 'US$'],
  ['rpm', 'Publicidad: ingresos por cada 1.000 visitas (RPM)', 3, 0, 20, 0.5, 'US$'],
];

export default function ingresos(root) {
  css('ingresos', `
  .ig-g { display: grid; gap: 20px; }
  @container (min-width: 820px) { .ig-g { grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr); align-items: start; } }
  .ig-f { display: grid; gap: 14px; }
  .ig-r label { display: block; margin-bottom: 4px; }
  .ig-r .row { gap: 10px; flex-wrap: nowrap; }
  .ig-r input[type="range"] { flex: 1; }
  .ig-r input[type="number"] { width: 108px; flex: none; text-align: right; font-variant-numeric: tabular-nums; }
  .ig-u { width: 30px; font-size: 14px; color: var(--muted); flex: none; }
  .ig-plot svg { display: block; width: 100%; }
  .ig-plot .ax { stroke: var(--ink-2); }
  .ig-plot .af { fill: var(--s1); } .ig-plot .pu { fill: var(--s2); }
  .ig-plot .slot { fill: transparent; cursor: default; }
  .ig-plot .slot:hover + g .af, .ig-plot .slot:hover + g .pu { opacity: .85; }
  .ig-plot .hl { fill: var(--ink); opacity: .05; }
  .ig-tg { margin-top: 6px; }
  .ig-tbl { margin-top: 10px; }
  .ig-tbl td:not(:first-child), .ig-tbl th:not(:first-child) { text-align: right; font-variant-numeric: tabular-nums; }
  `);
  const st = Object.fromEntries(FIELDS.map((f) => [f[0], f[2]]));
  Object.assign(st, store.get('herr-ingresos', {}));
  let table = false, width = 0;

  root.innerHTML = `
  <div class="tiles" id="ig-t"></div>
  <div class="ig-g">
    <div class="ig-f">${FIELDS.map(([k, l, d, mi, ma, step, u]) => `
      <div class="ig-r"><label for="ig-${k}">${esc(l)}</label><div class="row">
        <input type="range" id="ig-${k}-r" data-k="${k}" min="${mi}" max="${ma}" step="${step}" aria-label="${esc(l)}" tabindex="-1">
        <input type="number" id="ig-${k}" data-k="${k}" min="${mi}" step="${step}" inputmode="decimal"><span class="ig-u">${u}</span></div></div>`).join('')}
      <div class="row"><button type="button" class="btn btn-s" id="ig-reset">${icon('replay')}Valores de ejemplo</button></div>
    </div>
    <div>
      <div class="legend"><span><i style="background:var(--s1)"></i>Afiliados</span><span><i style="background:var(--s2)"></i>Publicidad</span></div>
      <div class="ig-plot" id="ig-plot"></div>
      <button type="button" class="chip ig-tg" id="ig-tb" aria-expanded="false">${icon('listcheck')}Ver los datos como tabla</button>
      <div class="tabla-wrap ig-tbl" id="ig-tbl" hidden></div>
    </div>
  </div>
  <p class="ex">Cifras orientativas con valores de ejemplo. Dependen mucho del tema, del país de tus visitas, de la temporada y del programa de afiliados.</p>`;

  const sync = () => FIELDS.forEach(([k]) => { $(`#ig-${k}`, root).value = st[k]; $(`#ig-${k}-r`, root).value = st[k]; });
  sync();

  const months = () => Array.from({ length: 12 }, (_, m) => {
    const v = st.visitas * (1 + st.crec / 100) ** m;
    const af = v * (st.ctr / 100) * (st.conv / 100) * st.com;
    const pu = (v / 1000) * st.rpm;
    return { m: m + 1, v, af, pu, t: af + pu };
  });

  function draw() {
    const box = $('#ig-plot', root);
    const data = months();
    const w = width || box.clientWidth || 500, h = Math.round(Math.min(320, Math.max(220, w * 0.55)));
    const m = { t: 12, r: 8, b: 46, l: 62 };
    const ticks = niceTicks(Math.max(1, ...data.map((d) => d.t)), 4);
    const yMax = ticks[ticks.length - 1];
    const y = scale(0, yMax, h - m.b, m.t);
    const slot = (w - m.l - m.r) / 12, bw = Math.min(24, slot * 0.62);
    box.replaceChildren();
    const s = svg('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, class: 'chart', role: 'img', 'aria-label': `Ingresos proyectados durante 12 meses: de ${usd(data[0].t)} en el mes 1 a ${usd(data[11].t)} en el mes 12.` }, box);
    const g = svg('g', { class: 'grid' }, s);
    for (const t of ticks) {
      svg('line', { x1: m.l, x2: w - m.r, y1: y(t), y2: y(t) }, g);
      svg('text', { x: m.l - 8, y: y(t) + 4, 'text-anchor': 'end' }, s).textContent = `US$ ${fmt(t)}`;
    }
    const hl = svg('rect', { class: 'hl', y: m.t, height: h - m.b - m.t, width: slot, x: -999, rx: 4 }, s);
    data.forEach((d, i) => {
      const cx = m.l + slot * i + slot / 2, x0 = cx - bw / 2;
      if (w >= 360 || i % 2 === 0 || i === 11) svg('text', { x: cx, y: h - m.b + 18, 'text-anchor': 'middle' }, s).textContent = d.m;
      const yAf = y(d.af), yTot = y(d.t), base = y(0);
      const bars = svg('g', {}, s);
      const topIsPu = d.pu > 0.0001;
      const roundTop = (x, yt, wd, yb) => {
        const r = Math.min(4, (yb - yt) / 2, wd / 2);
        return `M${x} ${yb}V${yt + r}Q${x} ${yt} ${x + r} ${yt}H${x + wd - r}Q${x + wd} ${yt} ${x + wd} ${yt + r}V${yb}Z`;
      };
      if (base - yAf > 0.5) {
        if (topIsPu) svg('rect', { class: 'af', x: x0, y: yAf, width: bw, height: base - yAf }, bars);
        else svg('path', { class: 'af', d: roundTop(x0, yAf, bw, base) }, bars);
      }
      if (topIsPu && yAf - 2 - yTot > 0.5) svg('path', { class: 'pu', d: roundTop(x0, yTot, bw, yAf - 2) }, bars);
      const hit = svg('rect', { class: 'slot', x: m.l + slot * i, y: m.t, width: slot, height: h - m.b - m.t }, s);
      const html = `<b>Mes ${d.m}</b>Afiliados: ${usd(d.af)}<br>Publicidad: ${usd(d.pu)}<br>Total: ${usd(d.t)}<br>${fmt(d.v)} visitas`;
      hit.addEventListener('pointermove', (e) => { hl.setAttribute('x', m.l + slot * i); tip.show(html, e.clientX, e.clientY); });
      hit.addEventListener('pointerdown', (e) => { hl.setAttribute('x', m.l + slot * i); tip.show(html, e.clientX, e.clientY); });
      hit.addEventListener('pointerleave', () => { hl.setAttribute('x', -999); tip.hide(); });
    });
    svg('line', { class: 'ax', x1: m.l, x2: w - m.r, y1: y(0), y2: y(0) }, s);
    svg('text', { x: m.l + (w - m.l - m.r) / 2, y: h - 6, 'text-anchor': 'middle' }, s).textContent = 'Mes';
  }

  function render() {
    const data = months();
    const total = data.reduce((a, d) => a + d.t, 0);
    $('#ig-t', root).innerHTML = [['Este mes', usd(data[0].t)], ['En el mes 12', usd(data[11].t)], ['Total del año', usd(total)], ['Visitas en el mes 12', fmt(data[11].v)]]
      .map(([l, v]) => `<div class="tile"><p>${l}</p><strong>${v}</strong></div>`).join('');
    $('#ig-tbl', root).innerHTML = `<table><thead><tr><th>Mes</th><th>Visitas</th><th>Afiliados</th><th>Publicidad</th><th>Total</th></tr></thead><tbody>${data.map((d) => `<tr><td>Mes ${d.m}</td><td>${fmt(d.v)}</td><td>${usd(d.af)}</td><td>${usd(d.pu)}</td><td>${usd(d.t)}</td></tr>`).join('')}</tbody></table>`;
    draw();
    store.set('herr-ingresos', st);
  }

  root.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const f = FIELDS.find((x) => x[0] === k);
    const v = Number(String(e.target.value).replace(',', '.'));
    if (!Number.isFinite(v)) return;
    st[k] = Math.max(f[3], v);
    if (e.target.type === 'range') $(`#ig-${k}`, root).value = st[k]; else $(`#ig-${k}-r`, root).value = Math.min(f[4], st[k]);
    render();
  });
  $('#ig-reset', root).addEventListener('click', () => { FIELDS.forEach(([k, , d]) => { st[k] = d; }); sync(); render(); });
  $('#ig-tb', root).addEventListener('click', (e) => {
    table = !table;
    $('#ig-tbl', root).hidden = !table;
    e.currentTarget.setAttribute('aria-expanded', String(table));
    e.currentTarget.lastChild.textContent = table ? 'Ocultar la tabla' : 'Ver los datos como tabla';
  });
  onWidth($('#ig-plot', root), (w) => { width = w; draw(); });
  render();
}
