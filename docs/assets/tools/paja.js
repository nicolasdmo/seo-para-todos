// Detector de relleno: muletillas, frases larguísimas y párrafos eternos.
import { $, esc, norm, icon, store, css, fmt, debounce, say } from '../kit.js?v=32e0e528';

// [frase normalizada (sin tildes), reemplazo sugerido ('' = quitar)]
const FILLER = [
  ['en el dia de hoy', 'hoy'], ['a dia de hoy', 'hoy'], ['hoy en dia', 'hoy'], ['en la actualidad', 'hoy'], ['en pleno siglo xxi', ''],
  ['es importante destacar que', ''], ['es importante mencionar que', ''], ['es importante senalar que', ''], ['cabe destacar que', ''], ['cabe mencionar que', ''], ['cabe senalar que', ''],
  ['hay que tener en cuenta que', ''], ['sin lugar a dudas', ''], ['sin duda alguna', ''], ['como todos sabemos', ''], ['como su propio nombre indica', ''], ['no es ningun secreto que', ''],
  ['te vamos a contar', 'te contamos'], ['vamos a explicarte', 'te explicamos'], ['a lo largo de este articulo', ''], ['en este articulo', ''], ['sigue leyendo para descubrir', ''], ['no te lo pierdas', ''],
  ['con el objetivo de', 'para'], ['con el fin de', 'para'], ['a fin de', 'para'], ['de cara a', 'para'],
  ['debido al hecho de que', 'porque'], ['debido a que', 'porque'], ['el hecho de que', 'que'],
  ['en el caso de que', 'si'], ['en el momento en que', 'cuando'], ['a la hora de', 'al'],
  ['llevar a cabo', 'hacer'], ['hacer uso de', 'usar'], ['tomar la decision de', 'decidir'], ['tener la capacidad de', 'poder'], ['dar comienzo a', 'empezar'],
  ['un gran numero de', 'muchos'], ['la gran mayoria de', 'la mayoría de'], ['en multiples ocasiones', 'a menudo'], ['una amplia variedad de', 'muchos'],
  ['en relacion con', 'sobre'], ['en lo que respecta a', 'sobre'], ['con respecto a', 'sobre'],
  ['es por ello que', 'por eso'], ['es por eso que', 'por eso'],
  ['de manera detallada', 'en detalle'], ['de forma sencilla', 'fácilmente'], ['de manera rapida', 'rápido'], ['de forma rapida', 'rápido'],
  ['en terminos generales', 'en general'], ['puede llegar a', 'puede'], ['pueden llegar a', 'pueden'],
  ['basicamente', ''], ['realmente', ''], ['literalmente', ''], ['absolutamente', ''], ['totalmente', ''], ['sumamente', 'muy'], ['completamente gratis', 'gratis'],
  ['necesidades, gustos y preferencias', 'gustos'],
];
const EXAMPLE = `En el día de hoy te vamos a contar todo lo que necesitas saber sobre las velas de soja. Es importante destacar que, a día de hoy, las velas de soja son una de las opciones más populares del mercado, y cabe mencionar que sin lugar a dudas tienen muchísimas ventajas.

A lo largo de este artículo vamos a explicarte de manera detallada cuáles son esas ventajas, con el objetivo de que puedas tomar la decisión de comprar la vela que mejor se adapte a tus necesidades, gustos y preferencias, teniendo en cuenta también el precio, el aroma, el tamaño del frasco y la duración que cada una de ellas puede llegar a ofrecerte en el momento en que la enciendas por primera vez en tu casa.

Como todos sabemos, la cera de soja es básicamente una cera vegetal. Hay que tener en cuenta que realmente arde más lento que la parafina.`;
const LONG_SENT = 30, LONG_PAR = 90;
const isLetter = (c) => /[a-z0-9ñ]/i.test(c || '');

function findFiller(text) {
  const n = norm(text);
  const hits = [];
  for (const [f, rep] of FILLER) {
    let i = n.indexOf(f);
    while (i >= 0) {
      if (!isLetter(n[i - 1]) && !isLetter(n[i + f.length])) hits.push({ s: i, e: i + f.length, rep });
      i = n.indexOf(f, i + f.length);
    }
  }
  hits.sort((a, b) => a.s - b.s || b.e - a.e);
  const out = [];
  for (const h of hits) if (!out.length || h.s >= out[out.length - 1].e) out.push(h);
  return out;
}
const words = (s) => (s.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) || []).length;

function analyze(text) {
  const hits = findFiller(text);
  const paras = [];
  const re = /[^\n]+/g;
  let m;
  while ((m = re.exec(text))) {
    const pText = m[0], pStart = m.index;
    if (!pText.trim()) continue;
    const sents = [];
    const sre = /[^.!?…]+(?:[.!?…]+|$)\s*/g;
    let sm;
    while ((sm = sre.exec(pText))) { if (!sm[0]) break; sents.push({ s: pStart + sm.index, e: pStart + sm.index + sm[0].length, w: words(sm[0]) }); if (sre.lastIndex >= pText.length) break; }
    paras.push({ s: pStart, e: pStart + pText.length, w: words(pText), sents });
  }
  return { hits, paras, total: words(text) };
}

function highlight(text, A) {
  let html = '';
  for (const p of A.paras) {
    let inner = '', cursor = p.s;
    for (const s of p.sents) {
      inner += esc(text.slice(cursor, s.s));
      cursor = s.e;
      let seg = '', i = s.s;
      for (const h of A.hits) {
        if (h.s < s.s || h.e > s.e) continue;
        seg += esc(text.slice(i, h.s));
        seg += `<mark class="pj-f" data-tip="${esc(h.rep ? `Mejor: «${h.rep}»` : 'Puedes quitarlo')}" tabindex="0">${esc(text.slice(h.s, h.e))}</mark>`;
        i = h.e;
      }
      seg += esc(text.slice(i, s.e));
      inner += s.w > LONG_SENT ? `<span class="pj-l" data-tip="Frase de ${s.w} palabras: pártela en dos.">${seg}</span>` : seg;
    }
    inner += esc(text.slice(cursor, p.e));
    html += `<p class="pj-p${p.w > LONG_PAR ? ' long' : ''}">${inner}${p.w > LONG_PAR ? `<span class="pj-pn">Párrafo de ${p.w} palabras</span>` : ''}</p>`;
  }
  return html || '<p class="pj-p">Escribe o pega un texto para analizarlo.</p>';
}

function clean(text) {
  const hits = findFiller(text);
  let out = '', i = 0;
  for (const h of hits) {
    const before = text.slice(i, h.s);
    const original = text.slice(h.s, h.e);
    const startSent = /(^|[.!?…]\s+|\n\s*)$/.test(out + before);
    let rep = h.rep;
    if (rep && original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) rep = rep[0].toUpperCase() + rep.slice(1);
    out += before + rep;
    i = h.e;
    if (!rep && startSent) out = out.replace(/(^|[.!?…]\s+|\n\s*)$/, '$1\u0001');
  }
  out += text.slice(i);
  return out
    .replace(/\u0001[\s,]*(\p{L})/gu, (_, c) => c.toUpperCase())
    .replace(/\u0001/g, '')
    .replace(/[ \t]+,/g, ',')
    .replace(/,(\s*,)+/g, ',')
    .replace(/([.!?…])\s*,\s*/g, '$1 ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ +([.!?…])/g, '$1')
    .replace(/(^|\n)[ \t]+/g, '$1');
}

export default function paja(root) {
  css('paja', `
  .pj-g { display: grid; gap: 16px; }
  @container (min-width: 820px) { .pj-g { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; } }
  .pj-in textarea { min-height: 260px; }
  .pj-acts { margin-top: 10px; gap: 8px; }
  .pj-out { padding: 14px 16px; border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule); max-height: 520px; overflow: auto; }
  .pj-p { margin: 0 0 12px; font-size: 15.5px; line-height: 1.7; position: relative; }
  .pj-p:last-child { margin-bottom: 0; }
  .pj-p.long { padding-left: 12px; box-shadow: inset 3px 0 0 var(--warn); padding-bottom: 22px; }
  .pj-pn { position: absolute; left: 12px; bottom: 0; font-size: 12.5px; font-weight: 700; color: var(--warm-ink); }
  .pj-f { background: color-mix(in srgb, var(--red) 18%, transparent); color: inherit; border-radius: 3px; padding: 0 2px; text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--red) 70%, transparent); cursor: help; }
  .pj-l { background: linear-gradient(transparent 62%, color-mix(in srgb, var(--warn) 45%, transparent) 62%); }
  .pj-leg { display: flex; flex-wrap: wrap; gap: 6px 16px; font-size: 13.5px; color: var(--ink-2); margin: 0 0 10px; }
  .pj-leg span { display: inline-flex; align-items: center; gap: 6px; }
  .pj-leg i { width: 22px; height: 12px; border-radius: 3px; display: inline-block; }
  .pj-fh { margin: 18px 0 4px; font-weight: 700; font-size: 15px; }
  .pj-list { margin: 0; padding-left: 1.2rem; font-size: 14.5px; columns: 2 240px; column-gap: 28px; }
  .pj-list li { break-inside: avoid; }
  .pj-list li { margin: 3px 0 !important; }
  `);

  let text = store.get('herr-paja', EXAMPLE);
  let undo = null;
  root.innerHTML = `
  <div class="tiles" id="pj-tiles"></div>
  <div class="pj-g">
    <div class="pj-in">
      <label for="pj-t" class="sr">Tu texto</label>
      <textarea id="pj-t" spellcheck="true"></textarea>
      <div class="row pj-acts">
        <button type="button" class="btn btn-p btn-s" id="pj-clean">${icon('sparkle')}Quitar las muletillas</button>
        <button type="button" class="btn btn-s" id="pj-undo" hidden>${icon('undo')}Deshacer</button>
        <button type="button" class="btn btn-s" id="pj-ex">${icon('doc')}Texto de ejemplo</button>
      </div>
      <p class="ex" id="pj-st" aria-live="polite">El texto de ejemplo es inventado y exagerado a propósito.</p>
      <div id="pj-found"></div>
    </div>
    <div>
      <p class="pj-leg"><span><i style="background:color-mix(in srgb, var(--red) 18%, transparent)"></i>Muletilla o relleno</span><span><i style="background:color-mix(in srgb, var(--warn) 45%, transparent)"></i>Frase de más de ${LONG_SENT} palabras</span><span><i style="box-shadow:inset 3px 0 0 var(--warn)"></i>Párrafo de más de ${LONG_PAR} palabras</span></p>
      <div class="pj-out" id="pj-out" aria-label="Texto analizado"></div>
    </div>
  </div>`;
  const ta = $('#pj-t', root), out = $('#pj-out', root);
  ta.value = text;

  function render() {
    text = ta.value;
    store.set('herr-paja', text);
    const A = analyze(text);
    const fillerWords = A.hits.reduce((s, h) => s + words(text.slice(h.s, h.e)) - words(h.rep), 0);
    const longS = A.paras.reduce((s, p) => s + p.sents.filter((x) => x.w > LONG_SENT).length, 0);
    const longP = A.paras.filter((p) => p.w > LONG_PAR).length;
    $('#pj-tiles', root).innerHTML = [
      ['Palabras', fmt(A.total), ''],
      ['Muletillas', fmt(A.hits.length), A.hits.length ? 'r' : 's'],
      ['Palabras que sobran', fmt(Math.max(0, fillerWords)), fillerWords > 0 ? 'r' : 's'],
      ['Frases muy largas', fmt(longS), longS ? 'r' : 's'],
      ['Párrafos muy largos', fmt(longP), longP ? 'r' : 's'],
    ].map(([l, v, c]) => `<div class="tile"><p>${l}</p><strong class="${c}">${v}</strong></div>`).join('');
    out.innerHTML = highlight(text, A);
    const groups = new Map();
    for (const h of A.hits) { const k = norm(text.slice(h.s, h.e)); const g = groups.get(k) || { t: text.slice(h.s, h.e), rep: h.rep, n: 0 }; g.n++; groups.set(k, g); }
    $('#pj-found', root).innerHTML = groups.size
      ? `<p class="pj-fh">Cambios sugeridos (${groups.size})</p><ul class="pj-list">${[...groups.values()].map((g) => `<li>«${esc(g.t)}»${g.n > 1 ? ` (${g.n})` : ''} → ${g.rep ? `«${esc(g.rep)}»` : 'quitar'}</li>`).join('')}</ul>`
      : A.total ? '<ul class="checks"><li>No encontramos muletillas de la lista. Revisa igual que cada frase diga algo nuevo.</li></ul>' : '';
  }

  ta.addEventListener('input', debounce(render, 150));
  $('#pj-clean', root).addEventListener('click', () => {
    const before = ta.value;
    const after = clean(before);
    if (after === before) { say($('#pj-st', root), 'No hay muletillas de la lista para quitar.'); return; }
    undo = before;
    ta.value = after;
    $('#pj-undo', root).hidden = false;
    render();
    say($('#pj-st', root), `Listo: el texto pasó de ${words(before)} a ${words(after)} palabras. Revisa que se lea natural.`);
  });
  $('#pj-undo', root).addEventListener('click', () => {
    if (undo === null) return;
    ta.value = undo;
    undo = null;
    $('#pj-undo', root).hidden = true;
    render();
    say($('#pj-st', root), 'Volviste al texto anterior.');
  });
  $('#pj-ex', root).addEventListener('click', () => { ta.value = EXAMPLE; undo = null; $('#pj-undo', root).hidden = true; render(); });
  render();
}
