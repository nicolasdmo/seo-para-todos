// Editor de descripción y capítulos: revisa las marcas de tiempo con las reglas de YouTube y muestra cómo se verían.
import { $, $$, esc, norm, icon, store, css, fmt, debounce, tip, copyButton, say } from '../kit.js?v=32e0e528';

const MAX = 5000;
const EX = {
  bien: { label: 'Bien armada', dur: '9:12', kw: 'limpiar cafetera italiana', text: `Cómo limpiar una cafetera italiana de aluminio o de acero sin dañarla, con cosas que ya tienes en casa. También te muestro los 3 errores que más la arruinan y cómo guardarla para que dure años.

Capítulos:
0:00 Qué vas a necesitar
0:38 Desarmar la cafetera
1:52 Limpiar el filtro y la junta de goma
3:40 Quitar el sarro con vinagre
5:25 Los 3 errores que la arruinan
7:48 Cómo guardarla para que no se oxide
8:41 Resumen en 30 segundos

Si la junta está dura o rota, en este video te muestro cómo cambiarla: https://www.youtube.com/watch?v=EJEMPLO

#cafeteraitaliana #cafe` },
  mal: { label: 'Con errores', dur: '9:12', kw: 'limpiar cafetera italiana', text: `Hola a todos!! Bienvenidos a un nuevo video del canal, no se olviden de suscribirse 🔔

👉 Mi tienda: https://ejemplo.com/tienda
👉 Instagram: https://ejemplo.com/instagram

0:15 intro
0:20 Materiales
3:40 Vinagre
1:52 Filtro y junta
5:25
9:40 Final

Gracias por mirar <3

#cafe #cafeteraitaliana #moka #coffee #barista #recetas #cocina #limpieza #hogar #tips #trucos #italia #desayuno #mate #vlog #viral` },
};
const GENERIC = /^(intro|introduccion|presentacion|final|fin|cierre|outro|saludo|despedida|parte \d+|capitulo \d+)$/;

const two = (n) => String(n).padStart(2, '0');
const fmtT = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
function toSec(t) {
  const p = t.split(':').map(Number);
  if (p.length === 3) return p[1] < 60 && p[2] < 60 ? p[0] * 3600 + p[1] * 60 + p[2] : null;
  if (p.length === 2) return p[1] < 60 ? p[0] * 60 + p[1] : null;
  return null;
}
function parseDur(t) {
  const s = String(t).trim();
  const v = /^\d{1,3}$/.test(s) ? Number(s) * 60 : /^\d{1,2}(:\d{2}){1,2}$/.test(s) ? toSec(s) : null;
  return v && v >= 30 && v <= 12 * 3600 ? v : null;
}
// Una marca de tiempo al principio de la línea ("1:52 Título") o al final ("Título - 1:52")
const T1 = /^\s*(?:[-•*·▶►]\s*)?[([]?((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]]?(?=\s|$)\s*(?:[-–—:|.]\s*)?(.*)$/;
const T2 = /^(.*?)\s*(?:[-–—:|]\s*)?[([]?((?:\d{1,2}:)?\d{1,2}:\d{2})[)\]]?\s*$/;
function chapters(text) {
  const out = [];
  text.split('\n').forEach((line, i) => {
    let m = line.match(T1), raw, title;
    if (m) { [, raw, title] = m; }
    else if ((m = line.match(T2)) && m[1].trim() && !/https?:\/\//i.test(m[1])) { [, title, raw] = m; }
    else return;
    const t = toSec(raw);
    if (t !== null) out.push({ i, t, title: title.trim() });
  });
  return out;
}

function chapterChecks(ch, dur, kw) {
  const C = [];
  const n = ch.length;
  const flag = (c, why) => { c.bad ||= why; };
  if (!n) return { C: [[2, 'No hay capítulos. Para crearlos, escribe una lista con el minuto y el título de cada parte, una por línea, empezando por 0:00.']], ok: false };
  let ok = true;
  if (ch[0].t !== 0) { ok = false; flag(ch[0], 'Tiene que ser 0:00'); C.push([0, `El primer capítulo tiene que empezar en 0:00, y el tuyo empieza en ${fmtT(ch[0].t)}.`]); }
  const dis = [];
  for (let k = 1; k < n; k++) if (ch[k].t <= ch[k - 1].t) dis.push(k);
  if (dis.length) {
    ok = false;
    dis.forEach((k) => flag(ch[k], ch[k].t === ch[k - 1].t ? 'Tiempo repetido' : 'Fuera de orden'));
    const k = dis[0];
    C.push([0, ch[k].t === ch[k - 1].t ? `Hay dos capítulos en ${fmtT(ch[k].t)}: cada uno necesita su propio momento.` : `Los tiempos tienen que ir de menor a mayor, y ${fmtT(ch[k].t)} aparece después de ${fmtT(ch[k - 1].t)}.`]);
  }
  if (n < 3) { ok = false; C.push([0, `Hacen falta al menos 3 capítulos y ${n === 1 ? 'hay uno solo' : 'hay 2'}.`]); }
  if (dur) {
    const over = ch.filter((c) => c.t >= dur);
    if (over.length) { ok = false; over.forEach((c) => flag(c, 'Después del final')); C.push([0, `${over.length === 1 ? `El capítulo de ${fmtT(over[0].t)} empieza` : `${over.length} capítulos empiezan`} después del final del video (${fmtT(dur)}).`]); }
  }
  if (!dis.length) {
    const short = [];
    for (let k = 0; k < n; k++) {
      const end = k < n - 1 ? ch[k + 1].t : dur;
      if (end && (!dur || ch[k].t < dur) && end - ch[k].t < 10) short.push(k);
    }
    if (short.length) {
      ok = false;
      short.forEach((k) => flag(ch[k], 'Menos de 10 s'));
      const k = short[0], end = k < n - 1 ? ch[k + 1].t : dur;
      C.push([0, `${ch[k].title ? `«${ch[k].title}»` : `El capítulo de ${fmtT(ch[k].t)}`} dura ${end - ch[k].t} segundos, y cada capítulo tiene que durar al menos 10.${short.length > 1 ? ` Hay ${short.length} así.` : ''}`]);
    }
  }
  const empty = ch.filter((c) => !c.title);
  if (empty.length) { ok = false; empty.forEach((c) => flag(c, 'Sin título')); C.push([0, `${empty.length === 1 ? `El capítulo de ${fmtT(empty[0].t)} no tiene` : `${empty.length} capítulos no tienen`} título.`]); }
  if (ok) C.unshift([1, `Los ${n} capítulos cumplen las reglas de YouTube: empiezan en 0:00, van en orden y cada uno dura al menos 10 segundos.`]);
  else C.push([2, 'Si no se cumplen todas las reglas, YouTube no muestra ningún capítulo.']);
  if (ch.some((c) => GENERIC.test(norm(c.title)))) C.push([2, 'Títulos como «Intro», «Final» o «Parte 2» no dicen nada. Describe qué pasa en cada parte: así la gente salta a lo que busca.']);
  if (ch.some((c) => c.title.length > 45)) C.push([2, 'Hay títulos de capítulo largos: en la barra del reproductor se cortan. Mejor cortos y concretos.']);
  const kws = norm(kw).split(/\s+/).filter((w) => w.length >= 4).map((w) => w.replace(/(es|s)$/, ''));
  if (ok && kws.length && !ch.some((c) => kws.some((w) => norm(c.title).includes(w)))) C.push([2, 'Ningún capítulo usa las palabras que busca la gente. Google puede mostrar los capítulos como momentos clave: que se entiendan solos.']);
  return { C, ok };
}

function descChecks(text, kw, ch) {
  const C = [];
  const len = text.length;
  if (len > MAX) C.push([0, `La descripción tiene ${fmt(len)} caracteres: YouTube acepta hasta 5.000.`]);
  if (/[<>]/.test(text)) C.push([0, 'YouTube no acepta los signos < y > en la descripción: quítalos.']);
  const first = text.split('\n').map((l) => l.trim()).find(Boolean) || '';
  const nf = norm(first);
  if (!first) C.push([0, 'La descripción está vacía.']);
  else if (/https?:\/\//i.test(first) && first.replace(/https?:\/\/\S+/g, '').trim().length < 40) C.push([0, 'Empieza con un enlace. Las primeras líneas son lo único que se ve sin desplegar: úsalas para contar de qué trata el video.']);
  else if (/^[^a-z0-9]*(hola|buen[oa]s|bienvenid|que tal)/.test(nf)) C.push([0, 'Empieza con un saludo. Las primeras líneas son lo único que se ve sin desplegar: úsalas para contar de qué trata el video.']);
  else C.push([1, 'Empieza contando de qué trata el video.']);
  const kws = norm(kw).split(/\s+/).filter((w) => w.length >= 3).map((w) => w.replace(/(es|s)$/, ''));
  if (kws.length && first) {
    const head = norm(text.slice(0, 160)), all = norm(text);
    C.push(kws.every((w) => head.includes(w)) ? [1, 'Lo que busca la gente aparece en la primera frase.'] : kws.every((w) => all.includes(w)) ? [0, 'Lo que busca la gente aparece, pero tarde: llévalo a la primera frase, de forma natural.'] : [0, 'La descripción no menciona lo que busca la gente. Inclúyelo en la primera frase, de forma natural.']);
  }
  const chLines = new Set(ch.map((c) => c.i));
  const prose = text.split('\n').filter((_, i) => !chLines.has(i)).join(' ').replace(/https?:\/\/\S+/g, '').replace(/#[\p{L}\p{N}_]+/gu, '').replace(/\s+/g, ' ').trim();
  if (first && prose.length < 100) C.push([2, 'Suma dos o tres frases que expliquen el video con tus palabras: ayudan a YouTube y a Google a entender de qué trata.']);
  const tags = text.match(/(?:^|\s)#[\p{L}\p{N}_]+/gu) || [];
  if (tags.length > 60) C.push([0, `Hay ${tags.length} hashtags: con más de 60, YouTube los ignora todos.`]);
  else if (tags.length > 15) C.push([2, `Hay ${tags.length} hashtags. Tantos parecen relleno: deja pocos, y que tengan que ver con el video.`]);
  else if (tags.length) C.push([1, `${tags.length === 1 ? 'Un hashtag' : `${tags.length} hashtags`}, sin exagerar. YouTube puede destacar hasta tres junto al video.`]);
  return C;
}

// Texto de la descripción con enlaces, marcas de tiempo y hashtags resaltados (sin enlaces reales)
const rich = (s) => esc(s)
  .replace(/https?:\/\/[^\s<]+/g, (u) => `<span class="lk">${u}</span>`)
  .replace(/(^|\n)(\s*)((?:\d{1,2}:)?\d{1,2}:\d{2})/g, '$1$2<span class="lk">$3</span>')
  .replace(/(^|\s)(#[\p{L}\p{N}_]+)/gu, '$1<span class="lk">$2</span>');

export default function capitulos(root, { toast }) {
  css('capitulos', `
  .cp-pre { margin-bottom: 16px; }
  .cp-l { font-size: 14px; color: var(--muted); margin-right: 4px; }
  .cp-g { display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; grid-template-areas: "f" "s" "c"; }
  .cp-f { grid-area: f; } .cp-side { grid-area: s; } .cp-c { grid-area: c; }
  @container (min-width: 820px) {
    .cp-g { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-areas: "f s" "c s"; align-items: start; }
    .cp-side { position: sticky; top: 84px; }
  }
  .cp-f .fld:last-child { margin-bottom: 0; }
  .cp-f .grid2 { align-items: end; }
  .cp-f textarea { min-height: 330px; font: 14px/1.6 var(--mono); }
  .cp-lab { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .cp-cnt { font-size: 13.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .cp-cnt.bad { color: var(--red-ink); font-weight: 650; }
  .cp-acts { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
  .cp-acts .copy-btn { position: static; min-height: 40px; padding: 0 14px; font-size: 14px; }
  .cp-h { font: 650 15.5px/1.3 var(--sans); margin: 20px 0 2px; }
  .cp-c .cp-h:first-child { margin-top: 0; }
  .cp-hs { font-size: 13.5px; color: var(--muted); margin: 0 0 10px; max-width: none !important; }
  .cp-pl { border-radius: 12px; overflow: hidden; background: #0f0f0f; color: #fff; }
  .cp-scr { position: relative; aspect-ratio: 16 / 9; max-height: 250px; width: 100%; display: grid; place-items: center; background: radial-gradient(120% 95% at 28% 18%, #47505a, #131619 72%); }
  .cp-st { margin: 0 !important; max-width: none !important; padding: 0 24px; text-align: center; }
  .cp-stt { display: block; margin-bottom: 8px; font: 600 13px/1 var(--mono); color: rgba(255, 255, 255, .72); }
  .cp-stn { display: block; font: 650 clamp(18px, 3.6cqi, 27px)/1.2 var(--sans); text-wrap: balance; }
  .cp-bar { position: relative; display: flex; align-items: center; gap: 2px; height: 18px; margin: 4px 12px 0; cursor: pointer; touch-action: none; }
  .cp-seg { position: relative; flex: var(--g) 1 0; min-width: 2px; height: 4px; background: rgba(255, 255, 255, .3); }
  .cp-seg i { position: absolute; inset: 0 auto 0 0; background: #ff0033; }
  .cp-seg.hov { height: 7px; }
  .cp-dot { position: absolute; top: 50%; width: 12px; height: 12px; border-radius: 50%; background: #ff0033; transform: translate(-50%, -50%); pointer-events: none; }
  .cp-ctl { display: flex; align-items: center; gap: 10px; padding: 2px 12px 11px; font: 13px/1.3 var(--sans); }
  .cp-ctl svg { width: 13px; height: 13px; fill: #fff; flex: none; }
  .cp-time { color: rgba(255, 255, 255, .85); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .cp-cn { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
  .cp-none { margin: -4px 0 0 !important; padding: 0 12px 11px; font-size: 12.5px; color: #ffc0c0; max-width: none !important; }
  ol.cp-list { list-style: none; margin: 10px 0 0; padding: 0; display: grid; gap: 2px; max-height: 292px; overflow: auto; }
  ol.cp-list > li { margin: 0 !important; max-width: none !important; }
  .cp-ch { width: 100%; display: grid; grid-template-columns: 62px minmax(0, 1fr) auto; align-items: center; gap: 10px; min-height: 40px; padding: 6px 10px; border: 0; border-radius: 8px; background: none; color: var(--ink); font-size: 15px; text-align: left; cursor: pointer; }
  .cp-ch:hover { background: var(--panel); }
  .cp-ch[aria-current="true"] { background: var(--panel); box-shadow: inset 0 0 0 1.5px var(--ink); }
  .cp-ch .t { font: 600 13.5px/1 var(--mono); color: var(--link); }
  .cp-ch .n { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cp-ch .n em { font-style: normal; color: var(--muted); }
  .cp-ch .d { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; white-space: nowrap; display: inline-flex; align-items: center; gap: 4px; }
  .cp-ch.bad .d { color: var(--red-ink); font-weight: 650; }
  .cp-ch .d .ico { width: 14px; height: 14px; }
  .cp-box { padding: 12px 14px; border-radius: 12px; background: var(--panel); font-size: 14px; line-height: 1.45; }
  .cp-meta { display: flex; flex-wrap: wrap; gap: 0 8px; margin: 0 0 2px !important; max-width: none !important; font-weight: 600; }
  .cp-txt { white-space: pre-line; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
  .cp-box .lk { color: var(--link); }
  .cp-more { font-weight: 600; }
  .cp-km { position: relative; display: flex; gap: 10px; overflow-x: auto; padding-bottom: 6px; scrollbar-width: thin; }
  .cp-k { flex: 0 0 146px; }
  .cp-kt { position: relative; aspect-ratio: 16 / 9; border-radius: 8px; background: linear-gradient(135deg, #4d5761, #1b2025); }
  .cp-kt span { position: absolute; left: 6px; bottom: 6px; padding: 1px 5px; border-radius: 4px; background: rgba(0, 0, 0, .78); color: #fff; font: 600 12px/18px var(--sans); }
  .cp-kt b { position: absolute; right: 8px; top: 5px; color: rgba(255, 255, 255, .45); font: 700 20px/1 var(--sans); }
  .cp-k p { margin: 6px 0 0 !important; max-width: none !important; font-size: 13.5px; line-height: 1.35; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .cp-off { padding: 14px; border-radius: 10px; background: var(--panel); font-size: 14.5px; color: var(--ink-2); margin: 0 !important; max-width: none !important; }
  `);

  const st = { dur: EX.bien.dur, kw: EX.bien.kw, text: EX.bien.text, pos: 200, ...store.get('herr-capitulos', {}) };
  root.innerHTML = `
  <div class="row cp-pre" role="group" aria-label="Cargar un ejemplo"><span class="cp-l">Ejemplos:</span>${Object.entries(EX).map(([k, e]) => `<button type="button" class="chip" data-p="${k}">${esc(e.label)}</button>`).join('')}</div>
  <div class="cp-g">
    <div class="cp-f">
      <div class="grid2">
        <div class="fld"><label for="cp-dur">Duración del video</label><input id="cp-dur" inputmode="numeric" autocomplete="off" placeholder="9:12" aria-describedby="cp-dur-e"><small id="cp-dur-e" class="sr" aria-live="polite"></small></div>
        <div class="fld"><label for="cp-kw">Lo que busca la gente <small>(opcional)</small></label><input id="cp-kw" autocomplete="off" maxlength="80"></div>
      </div>
      <div class="fld"><div class="cp-lab"><label for="cp-t">Descripción</label><span class="cp-cnt" id="cp-cnt"></span></div><textarea id="cp-t" rows="14" spellcheck="true"></textarea></div>
      <div class="cp-acts" id="cp-acts"><button type="button" class="btn btn-s" id="cp-fix" hidden>${icon('listcheck')}Ordenar y empezar en 0:00</button></div>
    </div>
    <div class="cp-side">
      <p class="cp-h" id="cp-plh">Así se ve en el reproductor</p>
      <div class="cp-pl" id="cp-pl"></div>
      <ol class="cp-list" id="cp-list" aria-labelledby="cp-plh"></ol>
      <p class="cp-h">El comienzo de la descripción</p>
      <p class="cp-hs">Es lo que se ve debajo del video antes de tocar «más».</p>
      <div class="cp-box" id="cp-box"></div>
      <p class="cp-h">En Google, como momentos clave</p>
      <p class="cp-hs">Google puede mostrar los capítulos en los resultados de video. Decide él cuándo.</p>
      <div id="cp-km"></div>
    </div>
    <div class="cp-c">
      <p class="cp-h">Capítulos</p><ul class="checks" id="cp-cc"></ul>
      <p class="cp-h">Descripción</p><ul class="checks" id="cp-dc"></ul>
      <p class="sr" id="cp-live" aria-live="polite"></p>
    </div>
  </div>
  <p class="ex">Maquetas aproximadas. Las reglas de los capítulos son las de la ayuda de YouTube; aun cumpliéndolas, YouTube puede no mostrarlos en algunos videos.</p>`;

  const I = { dur: $('#cp-dur', root), kw: $('#cp-kw', root), text: $('#cp-t', root) };
  const pl = $('#cp-pl', root);
  $('#cp-acts', root).prepend(copyButton(() => I.text.value, 'Copiar la descripción'));
  const fill = () => { I.dur.value = st.dur; I.kw.value = st.kw; I.text.value = st.text; };
  fill();

  let segs = [], D = 600, valid = false, ch = [];
  const segAt = (t) => segs.findIndex((s) => t >= s.t && t < s.end);

  function playhead() {
    const k = Math.max(0, segAt(Math.min(st.pos, D - 0.01)));
    $$('.cp-seg', pl).forEach((el, j) => {
      const s = segs[j];
      el.querySelector('i').style.width = `${st.pos >= s.end ? 100 : st.pos <= s.t ? 0 : ((st.pos - s.t) / (s.end - s.t)) * 100}%`;
    });
    const el = $$('.cp-seg', pl)[k], s = segs[k];
    if (el && s) $('.cp-dot', pl).style.left = `${el.offsetLeft + ((st.pos - s.t) / (s.end - s.t)) * el.offsetWidth}px`;
    $('.cp-time', pl).textContent = `${fmtT(st.pos)} / ${fmtT(D)}`;
    $('.cp-cn', pl).textContent = valid ? `• ${s.title} ›` : '';
    screen(k);
    $$('.cp-ch', root).forEach((b) => b.setAttribute('aria-current', String(valid && Number(b.dataset.k) === k)));
  }
  function screen(k) {
    const s = segs[k];
    $('.cp-stt', pl).textContent = valid ? `${fmtT(s.t)} · capítulo ${k + 1} de ${segs.length}` : fmtT(st.pos);
    $('.cp-stn', pl).textContent = valid ? s.title : 'Sin capítulos';
  }

  function render() {
    Object.assign(st, { dur: I.dur.value, kw: I.kw.value, text: I.text.value });
    const dur = parseDur(st.dur);
    $('#cp-dur-e', root).textContent = st.dur.trim() && !dur ? 'Escribe la duración como minutos y segundos, por ejemplo 9:12.' : '';
    I.dur.setAttribute('aria-invalid', String(!!st.dur.trim() && !dur));
    ch = chapters(st.text);
    const { C: cc, ok } = chapterChecks(ch, dur, st.kw);
    if (!dur && st.dur.trim()) cc.unshift([0, 'Revisa la duración del video: escríbela como minutos y segundos, por ejemplo 9:12.']);
    valid = ok && !!dur;
    D = dur || Math.max(60, (ch.length ? Math.max(...ch.map((c) => c.t)) : 0) + 60);
    st.pos = Math.min(st.pos, D - 1);
    segs = valid ? ch.map((c, k) => ({ t: c.t, end: k < ch.length - 1 ? ch[k + 1].t : D, title: c.title })) : [{ t: 0, end: D, title: '' }];

    pl.innerHTML = `<div class="cp-scr"><p class="cp-st"><span class="cp-stt"></span><strong class="cp-stn"></strong></p></div>
      <div class="cp-bar" aria-hidden="true">${segs.map((s) => `<div class="cp-seg" style="--g:${Math.max(0.001, s.end - s.t)}"><i></i></div>`).join('')}<span class="cp-dot"></span></div>
      <div class="cp-ctl"><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M1 1v12l10-6z"/></svg><span class="cp-time"></span><span class="cp-cn"></span></div>
      ${valid ? '' : `<p class="cp-none">${ch.length ? 'Así queda hoy: la barra va entera, sin capítulos, porque no se cumplen todas las reglas.' : 'Sin marcas de tiempo, la barra va entera.'}</p>`}`;
    pl.setAttribute('role', 'img');
    pl.setAttribute('aria-label', valid ? `Reproductor de ejemplo con ${segs.length} capítulos.` : 'Reproductor de ejemplo sin capítulos.');

    $('#cp-list', root).innerHTML = ch.length ? ch.map((c, k) => {
      const end = k < ch.length - 1 ? ch[k + 1].t : dur;
      const d = c.bad ? `${icon('alert')}${c.bad}` : end && end > c.t ? fmtT(end - c.t) : '';
      return `<li><button type="button" class="cp-ch${c.bad ? ' bad' : ''}" data-k="${valid ? k : -1}" data-t="${c.t}"><span class="t">${fmtT(c.t)}</span><span class="n">${c.title ? esc(c.title) : '<em>(sin título)</em>'}</span><span class="d">${d}</span></button></li>`;
    }).join('') : '';

    const tags = (st.text.match(/(?:^|\s)#[\p{L}\p{N}_]+/gu) || []).slice(0, 3).map((x) => x.trim());
    $('#cp-box', root).innerHTML = `<p class="cp-meta"><span>1,2 mil vistas</span><span>hace 3 semanas</span>${tags.map((x) => `<span class="lk">${esc(x)}</span>`).join('')}</p><div class="cp-txt">${rich(st.text.trim()) || '<em>(vacía)</em>'}</div><span class="cp-more">…más</span>`;

    $('#cp-km', root).innerHTML = valid
      ? `<div class="cp-km" role="list">${segs.map((s, k) => `<div class="cp-k" role="listitem"><div class="cp-kt" aria-hidden="true"><b>${k + 1}</b><span>${fmtT(s.t)}</span></div><p><span class="sr">${fmtT(s.t)}: </span>${esc(s.title)}</p></div>`).join('')}</div>`
      : '<p class="cp-off">Cuando los capítulos cumplan todas las reglas, aquí verás cómo podrían aparecer.</p>';

    $('#cp-cc', root).innerHTML = cc.map(([c, t]) => `<li class="${c === 1 ? '' : c === 0 ? 'no' : 'tip'}">${esc(t)}</li>`).join('');
    $('#cp-dc', root).innerHTML = descChecks(st.text, st.kw, ch).map(([c, t]) => `<li class="${c === 1 ? '' : c === 0 ? 'no' : 'tip'}">${esc(t)}</li>`).join('');
    const cnt = $('#cp-cnt', root);
    cnt.textContent = `${fmt(st.text.length)} de 5.000`;
    cnt.classList.toggle('bad', st.text.length > MAX);
    const dis = ch.some((c, k) => k && c.t <= ch[k - 1].t);
    $('#cp-fix', root).hidden = !ch.length || (!dis && ch[0].t === 0);
    $$('[data-p]', root).forEach((b) => b.setAttribute('aria-pressed', String(EX[b.dataset.p].text === st.text)));
    playhead();
    store.set('herr-capitulos', { dur: st.dur, kw: st.kw, text: st.text, pos: st.pos });
  }

  // Ordena las marcas de tiempo y hace que la primera empiece en 0:00
  $('#cp-fix', root).addEventListener('click', () => {
    const lines = I.text.value.split('\n');
    const list = chapters(I.text.value);
    if (!list.length) return;
    const slots = list.map((c) => c.i);
    const sorted = [...list].sort((a, b) => a.t - b.t);
    let msg = 'Ordené los capítulos de menor a mayor.';
    if (sorted[0].t > 0 && sorted[0].t <= 30) { msg = `Ordené los capítulos y moví «${sorted[0].title || fmtT(sorted[0].t)}» a 0:00.`; sorted[0] = { ...sorted[0], t: 0 }; }
    slots.forEach((slot, k) => { lines[slot] = `${fmtT(sorted[k].t)} ${sorted[k].title}`.trimEnd(); });
    if (sorted[0].t > 0) { lines.splice(slots[0], 0, '0:00 Introducción'); msg = 'Ordené los capítulos y sumé uno en 0:00: cámbiale el título por uno que describa esa parte.'; }
    I.text.value = lines.join('\n');
    render();
    toast?.(`${msg} Revisa los avisos que quedan.`);
    say($('#cp-live', root), msg);
  });

  const bar = () => $('.cp-bar', pl);
  const timeAt = (e) => { const r = bar().getBoundingClientRect(); return Math.min(D - 1, Math.max(0, ((e.clientX - r.left) / r.width) * D)); };
  pl.addEventListener('pointermove', (e) => {
    if (!e.target.closest('.cp-bar')) return;
    const t = timeAt(e), k = Math.max(0, segAt(t));
    $$('.cp-seg', pl).forEach((el, j) => el.classList.toggle('hov', valid && j === k));
    tip.show(`<b>${fmtT(t)}</b>${valid ? esc(segs[k].title) : 'Sin capítulos'}`, e.clientX, e.clientY - 30);
    screen(k);
  });
  pl.addEventListener('pointerleave', () => { tip.hide(); $$('.cp-seg', pl).forEach((el) => el.classList.remove('hov')); playhead(); });
  pl.addEventListener('pointerdown', (e) => { if (e.target.closest('.cp-bar')) { st.pos = timeAt(e); playhead(); } });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.cp-ch');
    if (b) { st.pos = Math.min(Number(b.dataset.t), D - 1); playhead(); return; }
    const p = e.target.closest('[data-p]');
    if (p) { Object.assign(st, { dur: EX[p.dataset.p].dur, kw: EX[p.dataset.p].kw, text: EX[p.dataset.p].text }); fill(); render(); }
  });
  $('.cp-f', root).addEventListener('input', debounce(render, 120));
  render();
}
