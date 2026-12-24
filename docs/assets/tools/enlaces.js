// Laboratorio de enlaces: PageRank en vivo sobre una web de 6 páginas.
import { $, $$, esc, icon, css, svg, onWidth, reduced, say, fmt, tween } from '../kit.js?v=7dcb6a00';

const BASE = [
  { id: 'ini', n: 'Inicio', x: 0.5, y: 0.13 },
  { id: 'cat', n: 'Categoría', x: 0.2, y: 0.5 },
  { id: 'gui', n: 'Guía', x: 0.8, y: 0.5 },
  { id: 'ra', n: 'Reseña A', x: 0.06, y: 0.87 },
  { id: 'rb', n: 'Reseña B', x: 0.42, y: 0.87 },
  { id: 'con', n: 'Contacto', x: 0.86, y: 0.87 },
];
const EXT = { id: 'ext', n: 'Otra web', x: 0.93, y: 0.2 };
const EXT_W = 0.35; // popularidad propia de la web externa (modelo simplificado)
const SILO = [['ini', 'cat'], ['ini', 'gui'], ['ini', 'con'], ['cat', 'ra'], ['cat', 'rb'], ['cat', 'ini'], ['gui', 'ra'], ['gui', 'rb'], ['gui', 'cat'], ['ra', 'rb'], ['rb', 'ra'], ['ra', 'cat'], ['rb', 'cat'], ['con', 'ini']];
const PRESETS = {
  nueva: { n: 'Web recién hecha', links: [['ini', 'cat'], ['ini', 'con'], ['cat', 'ra'], ['ra', 'ini'], ['con', 'ini'], ['gui', 'ini']] },
  silo: { n: 'Bien enlazada', links: SILO },
  menu: { n: 'Todo enlaza con todo', links: BASE.flatMap((a) => BASE.filter((b) => b !== a).map((b) => [a.id, b.id])) },
  externo: { n: 'Con un enlace externo', ext: true, links: [...SILO, ['ext', 'ra']] },
};
const ALL = [...BASE, EXT];
const nameOf = (id) => ALL.find((n) => n.id === id).n;

function pagerank(nodes, links, d = 0.85) {
  const ids = nodes.map((n) => n.id);
  const inner = ids.filter((id) => id !== 'ext');
  const out = Object.fromEntries(ids.map((id) => [id, links.filter((l) => l[0] === id).map((l) => l[1])]));
  const v = Object.fromEntries(ids.map((id) => [id, id === 'ext' ? EXT_W : 1 / inner.length]));
  let r = { ...v };
  for (let it = 0; it < 120; it++) {
    const nr = Object.fromEntries(ids.map((id) => [id, (1 - d) * v[id]]));
    let dangling = 0;
    for (const id of ids) {
      if (out[id].length) for (const t of out[id]) nr[t] += (d * r[id]) / out[id].length;
      else if (id !== 'ext') dangling += d * r[id];
    }
    for (const id of inner) nr[id] += dangling / inner.length;
    r = nr;
  }
  return Object.fromEntries(ids.map((id) => [id, r[id] * 100]));
}

export default function enlaces(root, { arg }) {
  css('enlaces', `
  .pr-top { margin-bottom: 12px; gap: 8px; }
  .pr-top .chip[aria-pressed="true"] { background: var(--ink); color: var(--bg); border-color: var(--ink); }
  .pr-g { display: grid; gap: 18px; }
  @container (min-width: 760px) { .pr-g { grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); align-items: start; } }
  .pr-stage { position: relative; border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule); }
  .pr-svg { display: block; width: 100%; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
  .pr-svg .ed { fill: none; stroke: color-mix(in srgb, var(--muted) 80%, transparent); stroke-width: 1.8; }
  .pr-svg .ed.ex { stroke: var(--red); stroke-dasharray: 5 4; }
  .pr-svg .flow { fill: var(--s1); }
  .pr-svg .flow.ex { fill: var(--red); }
  .pr-svg .nd { cursor: pointer; outline: none; }
  .pr-svg .nd .hit { fill: transparent; stroke: none; }
  .pr-svg .nd .c { fill: color-mix(in srgb, var(--s1) 16%, var(--bg)); stroke: var(--s1); stroke-width: 2; }
  .pr-svg .nd.ext .c { fill: color-mix(in srgb, var(--red) 12%, var(--bg)); stroke: var(--red); stroke-dasharray: 4 3; }
  .pr-svg .nd.sel .c, .pr-svg .nd:focus-visible .c { stroke: var(--ink); stroke-width: 3.5; }
  .pr-svg .nd:hover .c { stroke-width: 3; }
  .pr-svg .v { font: 700 14px var(--sans); fill: var(--ink); text-anchor: middle; dominant-baseline: central; pointer-events: none; }
  .pr-svg .l { font: 600 13px var(--sans); fill: var(--ink-2); text-anchor: middle; pointer-events: none; paint-order: stroke; stroke: var(--bg); stroke-width: 5px; stroke-linejoin: round; }
  .pr-svg .zone { fill: none; stroke: var(--rule-2); stroke-dasharray: 2 5; }
  .pr-svg .zl { font: 600 12px var(--sans); fill: var(--muted); }
  .pr-hint { margin: 10px 2px 0; font-size: 14.5px; color: var(--ink-2); min-height: 3em; }
  .pr-bars { display: grid; gap: 8px; margin: 4px 0 12px; }
  .pr-bar { display: grid; grid-template-columns: 82px minmax(0, 1fr) 34px; gap: 8px; align-items: center; font-size: 14px; }
  .pr-bar .t { height: 16px; position: relative; }
  .pr-bar .t i { position: absolute; inset: 0 auto 0 0; background: var(--s1); border-radius: 0 4px 4px 0; transition: width .45s cubic-bezier(.2,.8,.2,1); }
  .pr-bar b { text-align: right; font-variant-numeric: tabular-nums; }
  .pr-tot { font-size: 14.5px; margin: 0 0 10px; color: var(--ink-2); } .pr-tot b { color: var(--ink); font-size: 18px; }
  .pr-ins h4 { margin: 16px 0 6px; font-size: 15px; }
  `);

  const startKey = PRESETS[arg] ? arg : 'nueva';
  let hasExt = Boolean(PRESETS[startKey].ext);
  let links = PRESETS[startKey].links.map((l) => [...l]);
  const history = [];
  let sel = null, width = 0, height = 360, shown = null, anim = 0;
  let edgesG, flowsG, nodeEls = {}, edgeEls = [];

  root.innerHTML = `
  <div class="row pr-top" role="group" aria-label="Ejemplos de estructura">${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="chip" data-p="${k}" aria-pressed="${k === startKey}">${esc(p.n)}</button>`).join('')}
    <button type="button" class="chip" id="pr-undo" disabled>${icon('undo')}Deshacer</button></div>
  <div class="pr-g">
    <div><div class="pr-stage"><svg class="pr-svg" role="group" aria-label="Mapa de enlaces de la web"></svg></div>
      <p class="pr-hint" id="pr-hint" aria-live="polite">Toca una página y después otra para crear un enlace entre ellas, o para quitarlo si ya existe.</p></div>
    <div>
      <p class="pr-tot" id="pr-tot"></p>
      <div class="pr-bars">${BASE.map((n) => `<div class="pr-bar"><span>${esc(n.n)}</span><span class="t" data-id="${n.id}"><i></i></span><b data-id="${n.id}">0</b></div>`).join('')}</div>
      <div class="pr-ins" id="pr-ins"></div>
    </div>
  </div>
  <p class="ex">Modelo simplificado del PageRank original, con un factor de amortiguación de 0,85. Google usa muchas señales más, pero la idea de fondo sigue vigente: los enlaces reparten fuerza.</p>`;

  const svgEl = $('.pr-svg', root), hint = $('#pr-hint', root);
  const nodesNow = () => (hasExt ? ALL : BASE);
  const scores = () => pagerank(nodesNow(), links);
  const posOf = (n) => {
    const pad = 46;
    const x = n.id === 'ext' ? n.x : hasExt ? 0.02 + n.x * 0.74 : n.x;
    return { x: pad + x * (width - pad * 2), y: 34 + n.y * (height - 80) };
  };
  const radius = (id, sc) => (id === 'ext' ? 24 : 13 + Math.sqrt(Math.max(sc[id] || 0, 0)) * 3.1);

  function build() {
    height = Math.max(300, Math.min(430, Math.round(width * 0.62)));
    svgEl.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svgEl.setAttribute('height', height);
    svgEl.replaceChildren();
    const defs = svg('defs', {}, svgEl);
    for (const [id, col] of [['ar', 'var(--muted)'], ['arx', 'var(--red)']]) {
      const m = svg('marker', { id: `pr-${id}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 9, markerHeight: 9, orient: 'auto-start-reverse', markerUnits: 'userSpaceOnUse' }, defs);
      svg('path', { d: 'M0 0 10 5 0 10z', style: `fill:${col}` }, m);
    }
    if (hasExt) {
      const zx = 46 + 0.76 * (width - 92) + 34;
      svg('rect', { class: 'zone', x: 8, y: 8, width: zx - 8, height: height - 16, rx: 14 }, svgEl);
      svg('text', { class: 'zl', x: 22, y: 28 }, svgEl).textContent = 'Tu web';
    }
    edgesG = svg('g', {}, svgEl);
    flowsG = svg('g', {}, svgEl);
    const nodesG = svg('g', {}, svgEl);
    nodeEls = {};
    for (const n of nodesNow()) {
      const g = svg('g', { class: `nd${n.id === 'ext' ? ' ext' : ''}`, tabindex: 0, role: 'button', 'data-id': n.id }, nodesG);
      nodeEls[n.id] = { g, hit: svg('circle', { class: 'hit' }, g), c: svg('circle', { class: 'c' }, g), v: svg('text', { class: 'v' }, g), l: svg('text', { class: 'l' }, g) };
      nodeEls[n.id].l.textContent = n.n;
    }
  }

  function edgePath(a, b, sc) {
    const p0 = posOf(ALL.find((n) => n.id === a)), p2 = posOf(ALL.find((n) => n.id === b));
    const dx = p2.x - p0.x, dy = p2.y - p0.y, len = Math.hypot(dx, dy) || 1;
    const c = { x: (p0.x + p2.x) / 2 - (dy / len) * 16, y: (p0.y + p2.y) / 2 + (dx / len) * 16 };
    const u0 = Math.hypot(c.x - p0.x, c.y - p0.y) || 1, u2 = Math.hypot(p2.x - c.x, p2.y - c.y) || 1;
    const ra = radius(a, sc), rb = radius(b, sc) + 3;
    const s = { x: p0.x + ((c.x - p0.x) / u0) * ra, y: p0.y + ((c.y - p0.y) / u0) * ra };
    const e = { x: p2.x - ((p2.x - c.x) / u2) * rb, y: p2.y - ((p2.y - c.y) / u2) * rb };
    return { d: `M${s.x.toFixed(1)} ${s.y.toFixed(1)} Q${c.x.toFixed(1)} ${c.y.toFixed(1)} ${e.x.toFixed(1)} ${e.y.toFixed(1)}`, len };
  }

  function paint(sc) {
    for (const n of nodesNow()) {
      const el = nodeEls[n.id], p = posOf(n), r = radius(n.id, sc);
      el.hit.setAttribute('cx', p.x); el.hit.setAttribute('cy', p.y); el.hit.setAttribute('r', Math.max(r, 22) + 8);
      el.c.setAttribute('cx', p.x); el.c.setAttribute('cy', p.y); el.c.setAttribute('r', r.toFixed(1));
      el.v.setAttribute('x', p.x); el.v.setAttribute('y', p.y); el.v.textContent = n.id === 'ext' ? '' : fmt(sc[n.id]);
      el.l.setAttribute('x', p.x); el.l.setAttribute('y', (p.y + r + 17).toFixed(1));
    }
    for (const e of edgeEls) { const g = edgePath(e.a, e.b, sc); e.d = g.d; e.len = g.len; e.el.setAttribute('d', g.d); }
  }

  function flows(sc) {
    flowsG.replaceChildren();
    if (reduced()) return;
    const out = Object.fromEntries(nodesNow().map((n) => [n.id, links.filter((l) => l[0] === n.id).length]));
    const maxF = Math.max(...links.map((l) => sc[l[0]] / out[l[0]]), 1);
    edgeEls.forEach((e, k) => {
      const dot = svg('circle', { class: `flow${e.a === 'ext' ? ' ex' : ''}`, r: (2 + ((sc[e.a] / out[e.a]) / maxF) * 3.2).toFixed(1) }, flowsG);
      svg('animateMotion', { dur: `${(1.8 + e.len / 260).toFixed(2)}s`, repeatCount: 'indefinite', begin: `${((k * 0.37) % 2).toFixed(2)}s`, path: e.d }, dot);
    });
  }

  function panel(sc) {
    const inner = BASE.map((n) => n.id);
    const total = inner.reduce((s, id) => s + sc[id], 0);
    $('#pr-tot', root).innerHTML = `Fuerza total de tu web: <b>${fmt(total)}</b>${hasExt ? ' (sin el enlace externo sería 100)' : ''}`;
    const maxS = Math.max(...inner.map((id) => sc[id]));
    for (const n of BASE) {
      const t = root.querySelector(`.pr-bar .t[data-id="${n.id}"]`);
      t.querySelector('i').style.width = `${((sc[n.id] / maxS) * 100).toFixed(1)}%`;
      t.dataset.tip = `<b>${esc(n.n)}</b>${fmt(sc[n.id], 1)} puntos de fuerza`;
      root.querySelector(`.pr-bar b[data-id="${n.id}"]`).textContent = fmt(sc[n.id]);
    }
    const ins = [];
    const orphans = BASE.filter((n) => !links.some((l) => l[1] === n.id && l[0] !== 'ext'));
    const dead = BASE.filter((n) => !links.some((l) => l[0] === n.id));
    const best = BASE.reduce((a, b) => (sc[b.id] > sc[a.id] ? b : a));
    const worst = BASE.reduce((a, b) => (sc[b.id] < sc[a.id] ? b : a));
    const density = links.filter((l) => l[0] !== 'ext').length / (BASE.length * (BASE.length - 1));
    const list = (arr) => arr.map((o) => `«${o.n}»`).join(arr.length > 2 ? ', ' : ' y ');
    if (orphans.length) ins.push(['no', orphans.length > 1 ? `${list(orphans)} no reciben ningún enlace interno: son páginas huérfanas. A Google le cuesta encontrarlas y les llega poca fuerza.` : `${list(orphans)} no recibe ningún enlace interno: es una página huérfana. A Google le cuesta encontrarla y le llega poca fuerza.`]);
    if (dead.length) ins.push(['no', `${list(dead)} no ${dead.length > 1 ? 'enlazan' : 'enlaza'} a ninguna otra página: un callejón sin salida para el lector y para la fuerza.`]);
    if (density > 0.8) ins.push(['tip', 'Si todo enlaza con todo, la fuerza se reparte casi igual y no le dices a Google qué páginas importan más. Enlaza con intención.']);
    if (hasExt) {
      const tgt = links.filter((l) => l[0] === 'ext').map((l) => BASE.find((n) => n.id === l[1])).filter(Boolean);
      ins.push(tgt.length ? ['', `El enlace de «Otra web» le da fuerza a ${list(tgt)}, y desde ahí se reparte por tus enlaces internos. Por eso un buen enlace externo beneficia a toda la web.`] : ['tip', '«Otra web» no te enlaza: tócala y después toca una página tuya para crear el enlace.']);
    }
    ins.push(['', `La página con más fuerza es «${best.n}» (${fmt(sc[best.id])}) y la más débil, «${worst.n}» (${fmt(sc[worst.id])}). Enlaza desde las fuertes hacia las que quieres posicionar.`]);
    $('#pr-ins', root).innerHTML = `<h4>Lo que muestra el mapa</h4><ul class="checks">${ins.map(([c, t]) => `<li class="${c}">${t}</li>`).join('')}</ul>`;
    $('#pr-undo', root).disabled = !history.length;
    for (const n of nodesNow()) {
      const ins2 = links.filter((l) => l[1] === n.id && l[0] !== 'ext').length, outs = links.filter((l) => l[0] === n.id).length;
      nodeEls[n.id].g.setAttribute('aria-label', n.id === 'ext' ? `${n.n}: una web externa con su propia popularidad. Enlaza a ${outs} de tus páginas.` : `${n.n}: ${fmt(sc[n.id])} puntos. Recibe ${ins2} enlaces internos y enlaza a ${outs}.`);
      nodeEls[n.id].g.classList.toggle('sel', sel === n.id);
      nodeEls[n.id].g.setAttribute('aria-pressed', String(sel === n.id));
    }
  }

  function update(animate = true) {
    const sc = scores();
    edgesG.replaceChildren();
    edgeEls = links.map(([a, b]) => ({ a, b, el: svg('path', { class: `ed${a === 'ext' ? ' ex' : ''}`, 'marker-end': `url(#pr-${a === 'ext' ? 'arx' : 'ar'})` }, edgesG) }));
    panel(sc);
    const from = shown;
    const tok = ++anim;
    if (!animate || !from || reduced() || Object.keys(from).length !== Object.keys(sc).length) {
      shown = sc; paint(sc); flows(sc); return;
    }
    flowsG.replaceChildren();
    tween(0, 1, 480, (k) => {
      if (tok !== anim) return;
      paint(Object.fromEntries(Object.keys(sc).map((id) => [id, from[id] + (sc[id] - from[id]) * k])));
    }).then(() => { if (tok === anim) { shown = sc; paint(sc); flows(sc); } });
  }

  const snapshot = () => ({ links: links.map((l) => [...l]), hasExt });
  function relayout() { build(); shown = null; update(false); }

  function pick(id) {
    if (sel === null) {
      sel = id;
      hint.textContent = `Elegiste «${nameOf(id)}». Ahora toca la página a la que quieres enlazar, o la misma para cancelar.`;
      panel(shown || scores());
    } else if (sel === id) {
      sel = null;
      hint.textContent = 'Cancelado. Toca una página y después otra para enlazarlas.';
      panel(shown || scores());
    } else if (id === 'ext') {
      sel = null;
      hint.textContent = 'En este modelo tu web no enlaza hacia «Otra web». Elige una de tus páginas.';
      panel(shown || scores());
    } else {
      history.push(snapshot());
      if (history.length > 40) history.shift();
      const i = links.findIndex((l) => l[0] === sel && l[1] === id);
      if (i >= 0) { links.splice(i, 1); say(hint, `Quitaste el enlace de «${nameOf(sel)}» a «${nameOf(id)}».`); }
      else { links.push([sel, id]); say(hint, `Nuevo enlace: «${nameOf(sel)}» → «${nameOf(id)}». Mira cómo cambia la fuerza.`); }
      sel = null;
      $$('[data-p]', root).forEach((c) => c.setAttribute('aria-pressed', 'false'));
      update(true);
    }
    svgEl.querySelector(`[data-id="${id}"]`)?.focus();
  }

  svgEl.addEventListener('click', (e) => { const g = e.target.closest('.nd'); if (g) pick(g.dataset.id); });
  svgEl.addEventListener('keydown', (e) => { const g = e.target.closest('.nd'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(g.dataset.id); } });
  $$('[data-p]', root).forEach((b) => b.addEventListener('click', () => {
    history.push(snapshot());
    const p = PRESETS[b.dataset.p];
    const extChanged = Boolean(p.ext) !== hasExt;
    hasExt = Boolean(p.ext);
    links = p.links.map((l) => [...l]);
    sel = null;
    $$('[data-p]', root).forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    hint.textContent = `Ejemplo cargado: ${p.n}.`;
    if (extChanged) relayout(); else update(true);
  }));
  $('#pr-undo', root).addEventListener('click', () => {
    const prev = history.pop();
    if (!prev) return;
    const extChanged = prev.hasExt !== hasExt;
    links = prev.links;
    hasExt = prev.hasExt;
    sel = null;
    hint.textContent = 'Deshiciste el último cambio.';
    $$('[data-p]', root).forEach((c) => c.setAttribute('aria-pressed', 'false'));
    if (extChanged) relayout(); else update(true);
  });
  onWidth($('.pr-stage', root), (w) => { width = w; relayout(); });
}
