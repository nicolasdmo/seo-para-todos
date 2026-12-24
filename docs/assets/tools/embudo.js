// Embudo de un video: impresiones → clics → minutos vistos → tiempo de visualización.
import { $, $$, esc, icon, store, css, fmt, tip } from '../kit.js?v=32e0e528';

const FIELDS = [
  ['imp', 'Impresiones', 'Las veces que YouTube mostró la miniatura.', 20000, 0, 300000, 500, ''],
  ['ctr', 'CTR de impresiones', 'De cada 100 veces que se mostró, cuántas hicieron clic.', 4.5, 0, 20, 0.1, '%'],
  ['dur', 'Duración del video', '', 10, 0.5, 60, 0.5, 'min'],
  ['ret', 'Porcentaje medio visto', 'Qué parte del video mira, en promedio, cada persona.', 40, 1, 100, 1, '%'],
];
const PRESETS = {
  martin: { label: 'Martín · tutorial', imp: 20000, ctr: 4.5, dur: 10, ret: 40 },
  ana: { label: 'Ana · respuesta corta', imp: 8000, ctr: 6.2, dur: 4, ret: 58 },
  largo: { label: 'Video largo', imp: 15000, ctr: 3.2, dur: 24, ret: 31 },
};
const mmss = (min) => { const s = Math.round(min * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const hours = (h) => `${fmt(h, h < 10 ? 1 : 0)} h`;

export default function embudo(root) {
  css('embudo', `
  .em-pre { margin-bottom: 18px; }
  .em-l { font-size: 14px; color: var(--muted); margin-right: 4px; }
  .em-g { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
  @container (min-width: 820px) { .em-g { grid-template-columns: minmax(0, .82fr) minmax(0, 1.18fr); align-items: start; } }
  .em-f { display: grid; gap: 14px; }
  .em-r label { display: block; }
  .em-r small { display: block; font-size: 13.5px; color: var(--muted); margin: 1px 0 4px; }
  .em-r .row { gap: 10px; flex-wrap: nowrap; }
  .em-r input[type="range"] { flex: 1; }
  .em-r input[type="number"] { width: 108px; flex: none; text-align: right; font-variant-numeric: tabular-nums; }
  .em-u { width: 30px; font-size: 14px; color: var(--muted); flex: none; }
  .em-flow { display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1.1fr); align-items: center; gap: 6px; }
  .em-st { padding: 12px 14px; border-radius: 10px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule); }
  .em-st p { margin: 0; font-size: 13.5px; color: var(--muted); line-height: 1.3; }
  .em-st strong { display: block; margin-top: 3px; font-size: 25px; line-height: 1.1; font-weight: 650; font-variant-numeric: tabular-nums; }
  .em-st.tot { box-shadow: inset 0 0 0 1.5px var(--ink); }
  .em-ar { display: grid; justify-items: center; gap: 2px; font-size: 12.5px; line-height: 1.3; color: var(--ink-2); text-align: center; width: 84px; }
  .em-ar .ico { color: var(--muted); width: 18px; height: 18px; }
  .em-o { container: emo / inline-size; }
  @container emo (max-width: 559px) {
    .em-flow { grid-template-columns: minmax(0, 1fr); }
    .em-ar { width: auto; grid-auto-flow: column; justify-content: start; align-items: center; gap: 8px; padding-left: 12px; text-align: left; }
    .em-ar .ico { transform: rotate(90deg); }
  }
  .em-k { font-size: 15px; margin: 14px 0 0; color: var(--ink-2); }
  .em-h { font-size: 17px; margin: 24px 0 4px; }
  .em-hs { margin: 0 0 12px; font-size: 14.5px; color: var(--muted); }
  .em-bars { display: grid; gap: 12px; }
  .em-b p { margin: 0 0 5px; font-size: 14.5px; display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
  .em-b p b { font-variant-numeric: tabular-nums; white-space: nowrap; }
  .em-b p em { font-style: normal; font-weight: 650; color: var(--slate-ink); margin-left: 6px; }
  .em-t { height: 12px; }
  .em-t i { display: block; height: 100%; min-width: 2px; border-radius: 0 4px 4px 0; background: var(--s1); transition: width .35s ease; }
  .em-b.base .em-t i { background: var(--s0); }
  .em-in { margin-top: 14px; }
  `);

  const st = { ...PRESETS.martin, ...store.get('herr-embudo', {}) };

  root.innerHTML = `
  <div class="row em-pre" role="group" aria-label="Cargar un ejemplo"><span class="em-l">Ejemplos:</span>${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="chip" data-p="${k}">${esc(p.label)}</button>`).join('')}</div>
  <div class="em-g">
    <div class="em-f">${FIELDS.map(([k, l, help, , mi, ma, step, u]) => `
      <div class="em-r"><label for="em-${k}">${esc(l)}</label>${help ? `<small id="em-${k}-h">${esc(help)}</small>` : ''}<div class="row">
        <input type="range" id="em-${k}-r" data-k="${k}" min="${mi}" max="${ma}" step="${step}" aria-label="${esc(l)}" tabindex="-1">
        <input type="number" id="em-${k}" data-k="${k}" min="${mi}" step="${step}" inputmode="decimal"${help ? ` aria-describedby="em-${k}-h"` : ''}><span class="em-u">${u}</span></div></div>`).join('')}
    </div>
    <div class="em-o">
      <div class="em-flow" id="em-flow"></div>
      <p class="em-k" id="em-k"></p>
      <h4 class="em-h">¿Qué mejora rinde más?</h4>
      <p class="em-hs">Horas de visualización con las mismas impresiones.</p>
      <div class="em-bars" id="em-bars"></div>
      <ul class="checks em-in" id="em-in"></ul>
    </div>
  </div>
  <p class="ex">Cuenta simplificada con datos de ejemplo. En la realidad, YouTube suele mostrar más un video que consigue más clics y más minutos que lo habitual, así que una mejora puede rendir más de lo que muestra esta cuenta.</p>`;

  const sync = () => FIELDS.forEach(([k]) => { $(`#em-${k}`, root).value = st[k]; $(`#em-${k}-r`, root).value = st[k]; });

  const calc = (s) => {
    const views = s.imp * (s.ctr / 100);
    const avd = s.dur * (s.ret / 100);
    return { views, avd, h: (views * avd) / 60 };
  };

  function render() {
    const b = calc(st);
    $('#em-flow', root).innerHTML = `
      <div class="em-st"><p>Impresiones</p><strong>${fmt(st.imp)}</strong></div>
      <div class="em-ar">${icon('arrowR')}<span>${fmt(st.ctr, 1)} % hace clic</span></div>
      <div class="em-st"><p>Vistas</p><strong>${fmt(b.views)}</strong></div>
      <div class="em-ar">${icon('arrowR')}<span>cada una mira ${mmss(b.avd)} de ${mmss(st.dur)}</span></div>
      <div class="em-st tot"><p>Tiempo de visualización</p><strong>${hours(b.h)}</strong></div>`;

    const k = st.ctr < 2 ? 'Tu CTR está por debajo de lo común. Revisa la miniatura y el título, o si YouTube está mostrando el video a gente a la que no le interesa el tema.'
      : st.ctr > 10 ? 'Es un CTR muy alto. Suele pasar cuando casi todas las impresiones vienen de suscriptores o notificaciones; cuando YouTube lo muestre a público nuevo, va a bajar, y es normal.'
        : 'Según YouTube, la mitad de los canales y videos tiene un CTR de impresiones de entre el 2 % y el 10 %. Compáralo siempre con el promedio de tu propio canal.';
    $('#em-k', root).textContent = k;

    const ctrUp = Math.min(100, st.ctr + 1), retUp = Math.min(100, st.ret + 10);
    const rows = [
      ['base', 'Así está hoy', b.h, `${fmt(b.views)} vistas de ${mmss(b.avd)}`],
      ['ctr', `Un punto más de CTR (${fmt(st.ctr, 1)} % → ${fmt(ctrUp, 1)} %)`, calc({ ...st, ctr: ctrUp }).h, 'Mejor miniatura y mejor título'],
      ['ret', `10 puntos más de porcentaje visto (${fmt(st.ret)} % → ${fmt(retUp)} %)`, calc({ ...st, ret: retUp }).h, 'Mejor inicio, más ritmo, menos relleno'],
      ['two', 'Las dos mejoras juntas', calc({ ...st, ctr: ctrUp, ret: retUp }).h, 'Miniatura, título y guion'],
    ];
    const max = Math.max(...rows.map((r) => r[2]), 0.0001);
    $('#em-bars', root).innerHTML = rows.map(([id, label, h, how]) => {
      const d = b.h > 0 ? ((h - b.h) / b.h) * 100 : 0;
      return `<div class="em-b ${id === 'base' ? 'base' : ''}" data-how="${esc(how)}" data-l="${esc(label)}" data-v="${esc(hours(h))}"><p><span>${esc(label)}</span><b>${hours(h)}${id === 'base' ? '' : `<em>+${fmt(d, d < 10 ? 1 : 0)} %</em>`}</b></p><div class="em-t"><i style="width:${(h / max) * 100}%"></i></div></div>`;
    }).join('');

    const dC = st.ctr > 0 ? 1 / st.ctr : Infinity, dR = Math.min(100, st.ret + 10) / st.ret - 1;
    const tips = [];
    if (st.ctr === 0 || st.imp === 0) tips.push(['no', 'Sin impresiones o sin clics no hay vistas: empieza por la miniatura, el título y el tema.']);
    else if (Math.abs(dC - dR) < 0.03) tips.push(['tip', 'Con estos números, subir un punto el CTR rinde casi lo mismo que retener 10 puntos más. Ataca primero lo que te resulte más fácil.']);
    else if (dC > dR) tips.push(['tip', 'Con estos números, mejorar el CTR rinde más. Lo más rápido de cambiar es la miniatura y, después, el título.']);
    else tips.push(['tip', 'Con estos números, retener más rinde más. Revisa los primeros 30 segundos y las partes donde cae la curva de retención.']);
    if (st.ret < 30) tips.push(['no', 'Menos del 30 % visto: mira en qué momento se va la gente y recorta o reordena esa parte.']);
    if (st.dur >= 8) tips.push(['', 'Con 8 minutos o más puedes poner anuncios en la mitad del video, si tu canal está en el Programa de socios.']);
    $('#em-in', root).innerHTML = tips.map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join('');
    $$('[data-p]', root).forEach((x) => x.setAttribute('aria-pressed', String(['imp', 'ctr', 'dur', 'ret'].every((f) => PRESETS[x.dataset.p][f] === st[f]))));
    store.set('herr-embudo', { imp: st.imp, ctr: st.ctr, dur: st.dur, ret: st.ret });
  }

  root.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    const f = FIELDS.find((x) => x[0] === k);
    const v = Number(String(e.target.value).replace(',', '.'));
    if (!Number.isFinite(v)) return;
    st[k] = Math.min(k === 'ctr' || k === 'ret' ? 100 : Infinity, Math.max(f[4], v));
    if (e.target.type === 'range') $(`#em-${k}`, root).value = st[k]; else $(`#em-${k}-r`, root).value = Math.min(f[5], st[k]);
    render();
  });
  $$('[data-p]', root).forEach((b) => b.addEventListener('click', () => { Object.assign(st, PRESETS[b.dataset.p]); sync(); render(); }));
  const bars = $('#em-bars', root);
  bars.addEventListener('pointermove', (e) => {
    const r = e.target.closest('.em-b');
    if (!r) { tip.hide(); return; }
    tip.show(`<b>${esc(r.dataset.v)}</b>${esc(r.dataset.l)}<br>${esc(r.dataset.how)}`, e.clientX, e.clientY);
  });
  bars.addEventListener('pointerleave', () => tip.hide());
  sync();
  render();
}
