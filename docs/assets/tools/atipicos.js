// Detector de videos atípicos: encuentra los videos que rompieron el promedio de un canal.
import { $, $$, esc, icon, store, css, fmt, norm, debounce, tip } from '../kit.js?v=32e0e528';

const EX = {
  cafe: {
    label: 'Canal de café',
    text: `Cómo limpiar una cafetera italiana sin dañarla
48 K vistas • hace 1 año
Mi rutina de café de la mañana
1,9 K vistas • hace 1 año
Por qué tu café sale amargo (y cómo arreglarlo)
112 K vistas • hace 2 años
Probé 5 cafés de supermercado
3,1 K vistas • hace 10 meses
Unboxing de mi molinillo nuevo
1,2 K vistas • hace 9 meses
Cafetera italiana: cuánto café y cuánta agua poner
36 K vistas • hace 8 meses
Visité una tostadora de café en Córdoba
2,4 K vistas • hace 7 meses
Espresso en casa sin máquina: 3 métodos
5,6 K vistas • hace 6 meses
Respondo sus preguntas #3
890 vistas • hace 5 meses
Leche espumada con una prensa francesa
4,2 K vistas • hace 5 meses
Cafeteras italianas para inducción: cuál comprar
27 K vistas • hace 4 meses
Mi rincón del café 2026
2,2 K vistas • hace 3 meses
Café frío en 5 minutos
3,8 K vistas • hace 2 meses
El error que arruina tu cafetera italiana
19 K vistas • hace 3 semanas
Cata de cafés de especialidad
1,6 K vistas • hace 2 semanas
Un día en la feria del café
950 vistas • hace 5 días`,
  },
  mascotas: {
    label: 'Canal de mascotas',
    text: `¿Cada cuánto hay que vacunar a un gato? | 15.400
Presentamos al equipo de la veterinaria | 320
Qué hacer si tu perro comió chocolate | 48.200
Recorrido por la clínica | 410
Cómo cortarle las uñas a un gato sin estrés | 22.800
Día de adopción en el barrio | 650
Mi perro no quiere comer: cuándo preocuparse | 9.100
Consejos para el verano | 1.200
Castración de gatos: preguntas frecuentes | 3.900
Feliz Navidad de parte del equipo | 280
Cómo darle una pastilla a un gato | 31.500
Nuestra nueva sala de rayos | 540
Pulgas y garrapatas: qué producto elegir | 2.600`,
  },
};

const VIEWS = /(vistas?|visualizaciones|visualización|reproducciones|views?)\b/i;
const NUM = /(\d{1,3}(?:[.\s  ]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|mil|mill(?:ón|on|ones)?\.?|m|b)?(?![a-záéíóúñ])/i;
function num(s) {
  const m = String(s).match(NUM);
  if (!m) return null;
  let n = /^\d{1,3}([.\s  ]\d{3})+$/.test(m[1]) ? Number(m[1].replace(/[.\s  ]/g, '')) : Number(m[1].replace(',', '.'));
  const u = (m[2] || '').toLowerCase();
  if (u === 'k' || u === 'mil') n *= 1e3; else if (u.startsWith('m')) n *= 1e6; else if (u === 'b') n *= 1e9;
  return Number.isFinite(n) ? Math.round(n) : null;
}
function age(s) {
  const t = norm(s);
  const m = t.match(/hace\s+(\d+)\s*(segundo|minuto|hora|dia|semana|mes|ano)/) || t.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?\s+ago/);
  if (!m) return null;
  const k = { segundo: 0, minuto: 0, hora: 0, dia: 1 / 30, semana: 7 / 30, mes: 1, ano: 12, second: 0, minute: 0, hour: 0, day: 1 / 30, week: 7 / 30, month: 1, year: 12 }[m[2]];
  return Math.max(Number(m[1]) * k, 1 / 30);
}
function parse(text) {
  const out = [];
  let pending = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || /^\d{1,2}(:\d{2}){1,2}$/.test(line)) continue;
    const parts = line.split(/\t|\s*[;|]\s*/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2 && /\d/.test(parts[1])) {
      const v = num(parts[1]);
      if (v !== null) { out.push({ t: parts[0], v, a: age(parts.slice(1).join(' ')) }); pending = null; continue; }
    }
    const vm = line.match(VIEWS);
    if (vm && /\d/.test(line.slice(0, vm.index))) {
      const before = line.slice(0, vm.index);
      const numAt = before.search(/\d[\d.,\s  ]*\s*(?:k|mil|mill\w*\.?|m)?\s*(?:de\s*)?$/i);
      const titleHere = numAt > 0 ? before.slice(0, numAt).replace(/[\s\-–—·•,:|]+$/, '').trim() : '';
      const v = num(before.slice(Math.max(0, numAt)));
      const t = titleHere.length >= 6 ? titleHere : pending;
      if (t && v !== null) out.push({ t, v, a: age(line) });
      pending = null;
      continue;
    }
    pending = line;
  }
  return out;
}

const STOP = new Set('para como cual cuál cuando cuándo donde dónde quien quién porque pero desde hasta todo toda todos todas cada hace hacer haces video videos parte esto este esta estos estas eso esos esas nuestro nuestra nuevo nueva sobre entre sin con por que qué los las del una unos unas más mas muy tus mis sus nos les the and you your how what with from this that'.split(' '));
const stem = (w) => (w.length > 5 ? w.replace(/(es|s)$/, '') : w.length > 4 ? w.replace(/s$/, '') : w);
function words(title) {
  const seen = new Map();
  for (const w of norm(title).split(/[^a-z0-9ñ]+/)) {
    if (w.length < 4 || STOP.has(w) || /^\d+$/.test(w)) continue;
    const s = stem(w);
    if (!seen.has(s)) seen.set(s, w);
  }
  return seen;
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const short = (n) => (n >= 1e6 ? `${fmt(n / 1e6, n < 1e7 ? 1 : 0)} M` : n >= 1e4 ? `${fmt(n / 1e3, 0)} mil` : fmt(n));

export default function atipicos(root) {
  css('atipicos', `
  .at-pre { margin-bottom: 12px; }
  .at-l { font-size: 14px; color: var(--muted); margin-right: 4px; }
  .at-in textarea { min-height: 170px; font-size: 14.5px; }
  .at-help { font-size: 13.5px; color: var(--muted); margin: 6px 0 0; }
  .at-opts { margin: 16px 0 4px; gap: 8px 14px; }
  .at-msg { margin: 16px 0 0; }
  .at-leg { margin: 14px 0 8px; }
  .at-leg i.med { width: 0; height: 14px; border-left: 2px dashed var(--ink-2); border-radius: 0; }
  ol.at-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; --med: 10%; }
  .at-r { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr) 112px; align-items: center; gap: 4px 12px; padding: 7px 8px; border-radius: 8px; margin: 0 !important; max-width: none !important; }
  .at-r:hover { background: var(--bg); }
  .at-t { font-size: 14.5px; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .at-r.top .at-t { font-weight: 650; }
  .at-b { position: relative; height: 12px; }
  .at-b i { display: block; height: 100%; min-width: 2px; border-radius: 0 4px 4px 0; background: var(--s0); }
  .at-r.up .at-b i { background: var(--s1); } .at-r.top .at-b i { background: var(--s2); }
  .at-b::after { content: ""; position: absolute; left: var(--med); top: -6px; bottom: -6px; border-left: 2px dashed var(--ink-2); opacity: .55; }
  .at-v { font-size: 14px; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
  .at-x { display: inline-flex; align-items: center; gap: 3px; margin-left: 6px; padding: 1px 7px; border-radius: 999px; font-size: 12.5px; font-weight: 700; background: var(--panel); color: var(--ink); }
  .at-r.top .at-x { background: var(--s2); color: var(--on-red); }
  .at-x .ico { width: 12px; height: 12px; }
  @container (max-width: 560px) {
    .at-r { grid-template-columns: minmax(0, 1fr) auto; }
    .at-t { grid-column: 1 / -1; white-space: normal; }
  }
  .at-more { font-size: 13.5px; color: var(--muted); margin: 8px 0 0; }
  .at-w { margin: 22px 0 0; }
  .at-w h4 { font-size: 17px; margin: 0 0 8px; }
  .at-chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .at-chip { padding: 6px 12px; border-radius: 10px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule-2); font-size: 14px; line-height: 1.35; }
  .at-chip b { display: block; font-size: 15.5px; }
  .at-chip span { color: var(--muted); font-size: 13px; }
  `);

  const saved = store.get('herr-atipicos', null);
  const st = { text: EX.cafe.text, mode: 'total', ...(saved || {}) };

  root.innerHTML = `
  <div class="row at-pre" role="group" aria-label="Cargar un ejemplo"><span class="at-l">Ejemplos:</span>${Object.entries(EX).map(([k, e]) => `<button type="button" class="chip" data-ex="${k}">${esc(e.label)}</button>`).join('')}<button type="button" class="chip" data-ex="">${icon('x')}Vaciar</button></div>
  <div class="fld at-in"><label for="at-tx">Videos del canal</label><textarea id="at-tx" spellcheck="false"></textarea>
  <p class="at-help">Entra en la pestaña «Videos» de un canal, selecciona la lista con el mouse, cópiala y pégala aquí. También sirve una tabla con el título y las vistas separados por tabulación, punto y coma o barra vertical.</p></div>
  <div class="row at-opts" id="at-opts" hidden><span class="at-l">Comparar por:</span><div class="seg" role="group" aria-label="Comparar por"><button type="button" data-m="total">Vistas totales</button><button type="button" data-m="mes">Vistas por mes</button></div></div>
  <div id="at-out" aria-live="polite"></div>
  <p class="ex">Los canales y las cifras de los ejemplos son ficticios. Un video atípico es una pista, no una garantía: mira también el título, la miniatura y la fecha.</p>`;

  const tx = $('#at-tx', root), out = $('#at-out', root), opts = $('#at-opts', root);
  tx.value = st.text;

  function render() {
    st.text = tx.value;
    store.set('herr-atipicos', st);
    const list = parse(st.text);
    const withAge = list.filter((x) => x.a !== null).length;
    const canMonth = list.length > 0 && withAge / list.length >= 0.8;
    opts.hidden = !canMonth;
    const mode = canMonth ? st.mode : 'total';
    $$('[data-m]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === mode)));
    if (list.length < 5) {
      out.innerHTML = `<ul class="checks at-msg"><li class="tip">${list.length ? `Encontré ${list.length} ${list.length === 1 ? 'video' : 'videos'}.` : 'Todavía no encontré videos.'} Pega al menos 5 para comparar; lo ideal es entre 15 y 50.</li></ul>`;
      return;
    }
    const metric = (x) => (mode === 'mes' ? x.v / Math.max(x.a, 1) : x.v);
    const med = median(list.map(metric)) || 1;
    const rows = list.map((x) => ({ ...x, m: metric(x), k: metric(x) / med }))
      .map((x) => ({ ...x, c: x.k >= 3 ? 'top' : x.k >= 2 ? 'up' : x.k < 0.5 ? 'low' : 'mid' }))
      .sort((a, b) => b.m - a.m);
    const max = rows[0].m || 1;
    const tops = rows.filter((x) => x.c === 'top'), ups = rows.filter((x) => x.c === 'up');
    const unit = mode === 'mes' ? 'vistas al mes' : 'vistas';
    const shown = rows.slice(0, 40);

    // Palabras que se repiten en los atípicos
    const O = tops.length >= 2 ? tops : [...tops, ...ups];
    const R = rows.filter((x) => !O.includes(x));
    let chips = '';
    if (O.length >= 2) {
      const cnt = new Map();
      const add = (arr, key) => arr.forEach((x) => words(x.t).forEach((orig, s) => { const e = cnt.get(s) || { w: orig, o: 0, r: 0 }; e[key]++; cnt.set(s, e); }));
      add(O, 'o'); add(R, 'r');
      const best = [...cnt.values()].filter((e) => e.o >= 2)
        .sort((a, b) => (b.o / O.length - b.r / Math.max(1, R.length)) - (a.o / O.length - a.r / Math.max(1, R.length)) || b.o - a.o).slice(0, 6);
      if (best.length) chips = `<div class="at-w"><h4>Lo que se repite en los videos que más funcionaron</h4><div class="at-chips">${best.map((e) => `<span class="at-chip"><b>${esc(e.w)}</b><span>en ${e.o} de ${O.length} destacados · ${e.r} del resto</span></span>`).join('')}</div></div>`;
    }

    const notes = [];
    if (tops.length) notes.push(['', `${tops.length} ${tops.length === 1 ? 'video sacó' : 'videos sacaron'} 3 veces o más que la mediana. Son temas que ya demostraron interés.`]);
    else notes.push(['tip', 'Ningún video triplica la mediana: el canal es parejo. Mira los que están por encima (el doble o más).']);
    if (mode === 'mes') notes.push(['tip', 'Por mes, los videos de menos de un mes cuentan como si tuvieran uno, para no exagerar a los recién publicados.']);
    else if (canMonth) notes.push(['tip', 'Un video viejo acumula más vistas. Prueba «Vistas por mes» para ver cuáles siguen vivos hoy.']);
    notes.push(['tip', 'Si el canal es de otra persona, no copies el video: haz uno mejor sobre la misma necesidad, más claro, más completo o más actual.']);
    notes.push(['tip', 'Si el canal es tuyo, no abandones el tema que funcionó: haz segundas partes, responde las preguntas de los comentarios y arma una lista de reproducción.']);

    out.innerHTML = `
      <div class="tiles"><div class="tile"><p>Videos analizados</p><strong>${list.length}</strong></div><div class="tile"><p>Mediana del canal</p><strong>${short(med)}</strong></div><div class="tile"><p>Atípicos (×3 o más)</p><strong class="${tops.length ? 'r' : ''}">${tops.length}</strong></div><div class="tile"><p>El que más rompió</p><strong>×${fmt(rows[0].k, 1)}</strong></div></div>
      <div class="legend at-leg"><span><i style="background:var(--s2)"></i>Atípico: 3 veces la mediana o más</span><span><i style="background:var(--s1)"></i>Por encima: el doble o más</span><span><i style="background:var(--s0)"></i>Resto</span><span><i class="med"></i>Mediana (${esc(short(med))} ${unit})</span></div>
      <ol class="at-list" style="--med:${(med / max) * 100}%" aria-label="Videos ordenados por ${unit}">${shown.map((x) => `
        <li class="at-r ${x.c}" data-i="${rows.indexOf(x)}"><span class="at-t">${esc(x.t)}</span><span class="at-b" aria-hidden="true"><i style="width:${(x.m / max) * 100}%"></i></span><span class="at-v">${short(x.m)}${x.c === 'top' || x.c === 'up' ? `<b class="at-x">${x.c === 'top' ? icon('star') : ''}×${fmt(x.k, 1)}</b>` : ''}<span class="sr"> ${unit}${x.c === 'top' ? ', atípico' : x.c === 'up' ? ', por encima de la mediana' : ''}</span></span></li>`).join('')}</ol>
      ${rows.length > shown.length ? `<p class="at-more">Y ${rows.length - shown.length} videos más por debajo.</p>` : ''}
      ${chips}
      <ul class="checks at-w">${notes.map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join('')}</ul>`;

    const ol = $('.at-list', out);
    ol.addEventListener('pointermove', (e) => {
      const li = e.target.closest('.at-r');
      if (!li) { tip.hide(); return; }
      const x = rows[Number(li.dataset.i)];
      tip.show(`<b>${esc(x.t)}</b>${fmt(x.v)} vistas${x.a !== null ? ` · publicado hace ${x.a >= 12 ? `${fmt(x.a / 12, x.a >= 24 ? 0 : 1)} ${x.a >= 24 ? 'años' : 'año'}` : x.a >= 1 ? `${fmt(x.a)} ${Math.round(x.a) === 1 ? 'mes' : 'meses'}` : 'menos de un mes'}` : ''}<br>${fmt(x.k, 1)} veces la mediana`, e.clientX, e.clientY);
    });
    ol.addEventListener('pointerleave', () => tip.hide());
  }

  tx.addEventListener('input', debounce(render, 200));
  $$('[data-ex]', root).forEach((b) => b.addEventListener('click', () => {
    tx.value = b.dataset.ex ? EX[b.dataset.ex].text : '';
    render();
    if (!b.dataset.ex) tx.focus();
  }));
  $$('[data-m]', root).forEach((b) => b.addEventListener('click', () => { st.mode = b.dataset.m; render(); }));
  render();
}
