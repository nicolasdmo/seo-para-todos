// Simulador de miniaturas: tu miniatura y tu título en el celular, el inicio, la búsqueda y los sugeridos.
// Las vistas son maquetas genéricas (sin marcas) con medidas parecidas a las reales.
import { $, $$, esc, norm, icon, store, css, fmt, debounce, onWidth } from '../kit.js?v=32e0e528';

const FONT = 'Roboto, Arial, sans-serif';
const L = {
  movil: { n: 'Celular', i: 'phone', W: 390, tf: `500 15px ${FONT}`, tw: 286 },
  inicio: { n: 'Computadora', i: 'monitor', W: 992, tf: `500 16px ${FONT}`, tw: 237 },
  busqueda: { n: 'Búsqueda', i: 'search', W: 992, tf: `400 18px ${FONT}`, tw: 584 },
  sugeridos: { n: 'Sugeridos', i: 'layers', W: 434, tf: `500 14px ${FONT}`, tw: 226 },
};

// Miniaturas de ejemplo: degradado, un motivo (personaje, cara o gráfico) y el texto
const PRESETS = {
  martinMal: { label: 'Martín · primera versión', niche: 'cafe', title: 'Cómo limpiar tu cafetera italiana', thumbText: 'Cómo limpiar tu cafetera italiana', channel: 'Cafeteras en Casa', kw: 'limpiar cafetera italiana', dur: '9:12', views: '1,2 mil vistas', ago: 'hace 3 semanas',
    desc: 'Hola a todos, bienvenidos a un nuevo video del canal. Hoy vamos a ver un tema que me pidieron mucho en los comentarios.',
    th: { bg: ['#a3a9ae', '#868d93'], m: 'martin', ms: 112, tc: '#f3f4f6', sc: '#6b7280', sw: 0.07 } },
  martin: { label: 'Martín · mejorada', niche: 'cafe', title: 'Cómo limpiar una cafetera italiana sin dañarla (3 errores comunes)', thumbText: '¿Negra por dentro?', channel: 'Cafeteras en Casa', kw: 'limpiar cafetera italiana', dur: '9:12', views: '1,2 mil vistas', ago: 'hace 3 semanas',
    desc: 'Cómo limpiar una cafetera italiana de aluminio o de acero paso a paso, qué productos no usar nunca y los 3 errores que la arruinan.',
    th: { bg: ['#ffb44a', '#e4560f'], m: 'martin', glow: 1 } },
  sofia: { label: 'Sofía · velas', niche: 'velas', title: 'Hice 50 velas en un día: lo que nadie te cuenta de vender a mano', thumbText: '50 velas', channel: 'Velas del Sur', kw: 'velas de soja', dur: '14:05', views: '8,4 mil vistas', ago: 'hace 2 meses',
    desc: 'Un día entero en el taller: cómo preparo un pedido grande de velas de soja, cuánto cuesta cada una y qué haría distinto.',
    th: { bg: ['#2a1b3d', '#62306f'], m: 'sofia', glow: 1, tc: '#ffd166' } },
  ana: { label: 'Ana · mascotas', niche: 'mascotas', title: '¿Tu gato no toma agua? 5 trucos que usamos en la veterinaria', thumbText: 'No toma agua', channel: 'Veterinaria Patitas', kw: 'gato no toma agua', dur: '6:48', views: '23 mil vistas', ago: 'hace 1 mes',
    desc: 'Si tu gato no toma agua, estos 5 trucos ayudan a que tome más. También te cuento qué señales indican que tiene que ir al veterinario.',
    th: { bg: ['#14857b', '#114e49'], m: 'ana', glow: 1 } },
};

// Otros videos del mismo tema, para ver si el tuyo se destaca
const NICHES = {
  cafe: [
    { title: 'La forma correcta de usar una cafetera italiana', channel: 'Barista en Casa', views: '310 mil vistas', ago: 'hace 2 años', dur: '11:20', d: 'Agua, café y fuego: el paso a paso para que la cafetera italiana no queme el café.', th: { t: 'Así no', bg: ['#2563eb', '#1e3a8a'], m: 'cara', tc: '#fde047' } },
    { title: 'Probé 10 cafeteras baratas: cuál vale la pena', channel: 'Café Sin Vueltas', views: '96 mil vistas', ago: 'hace 5 meses', dur: '18:42', d: 'Diez cafeteras de menos de 30 dólares, probadas durante un mes.', th: { t: '10 cafeteras', bg: ['#f5f5f4', '#d6d3d1'], m: 'grafico', tc: '#111827', sc: '#ffffff', gc: '#111827' } },
    { title: 'Café de especialidad para principiantes', channel: 'Tostado Lento', views: '54 mil vistas', ago: 'hace 1 año', dur: '15:03', d: 'Qué es el café de especialidad y cómo empezar sin gastar de más.', th: { t: 'Empieza acá', bg: ['#166534', '#14532d'], m: 'cara', side: 'l', skin: '#c68d64', hair: '#111' } },
    { title: 'Mi cafetera italiana explotó (y por qué pasó)', channel: 'Cocina Real', views: '1,2 M de vistas', ago: 'hace 3 años', dur: '8:05', d: 'Lo que pasa cuando la válvula de seguridad está tapada.', th: { t: '¡Boom!', bg: ['#dc2626', '#7f1d1d'], m: 'martin', glow: 1 } },
    { title: 'Cómo hacer espuma de leche sin máquina', channel: 'Barista en Casa', views: '41 mil vistas', ago: 'hace 8 meses', dur: '6:31', d: 'Tres métodos caseros para espumar la leche.', th: { t: 'Sin máquina', bg: ['#a16207', '#713f12'], m: 'cara', skin: '#e9b48f', hair: '#7c3f14' } },
  ],
  velas: [
    { title: 'Cómo hacer velas de soja en casa paso a paso', channel: 'Taller Aroma', views: '220 mil vistas', ago: 'hace 1 año', dur: '16:20', d: 'Todo lo que necesitas para tu primera vela de soja.', th: { t: 'Paso a paso', bg: ['#fef3c7', '#fcd34d'], m: 'sofia', tc: '#78350f', sc: '#ffffff' } },
    { title: 'Vender velas hechas a mano: mi primer año', channel: 'Emprende Fácil', views: '88 mil vistas', ago: 'hace 6 meses', dur: '21:45', d: 'Cuánto gané, cuánto gasté y qué aprendí vendiendo velas.', th: { t: 'Mi primer año', bg: ['#047857', '#064e3b'], m: 'cara', skin: '#f1c6a3', hair: '#b45309' } },
    { title: 'Errores al hacer velas (y cómo evitarlos)', channel: 'Hecho a Mano', views: '64 mil vistas', ago: 'hace 9 meses', dur: '12:10', d: 'Hundimientos, mechas que se ahogan y aromas que no se sienten.', th: { t: '5 errores', bg: ['#9a3412', '#431407'], m: 'sofia', side: 'l', glow: 1 } },
    { title: 'Velas aromáticas: qué cera elegir', channel: 'Taller Aroma', views: '31 mil vistas', ago: 'hace 2 años', dur: '9:58', d: 'Soja, parafina, coco o abeja: ventajas de cada una.', th: { t: 'Soja o parafina', bg: ['#e0f2fe', '#7dd3fc'], m: 'grafico', tc: '#0c4a6e', sc: '#ffffff', gc: '#0c4a6e' } },
    { title: 'Empaquetando pedidos de velas', channel: 'Velita', views: '12 mil vistas', ago: 'hace 3 semanas', dur: '4:12', d: 'Un día de envíos en el taller.', th: { t: '', bg: ['#fbcfe8', '#f472b6'], m: 'sofia', glow: 1 } },
  ],
  mascotas: [
    { title: 'Señales de que tu gato está deshidratado', channel: 'Vet en Casa', views: '140 mil vistas', ago: 'hace 1 año', dur: '7:44', d: 'Cómo darte cuenta a tiempo y cuándo ir a la guardia.', th: { t: '¡Alerta!', bg: ['#dc2626', '#991b1b'], m: 'cara', skin: '#f1c6a3', hair: '#3b2417' } },
    { title: 'Por qué tu gato no toma agua del plato', channel: 'Mundo Felino', views: '75 mil vistas', ago: 'hace 4 meses', dur: '10:02', d: 'El plato, el lugar y el agua: lo que les molesta a los gatos.', th: { t: 'El plato', bg: ['#f8fafc', '#cbd5e1'], m: 'ana', tc: '#0f172a', sc: '#ffffff' } },
    { title: 'Fuentes de agua para gatos: ¿valen la pena?', channel: 'Gatos y Más', views: '39 mil vistas', ago: 'hace 7 meses', dur: '13:30', d: 'Probamos 4 fuentes durante un mes con 3 gatos.', th: { t: '¿Valen la pena?', bg: ['#4f46e5', '#312e81'], m: 'grafico' } },
    { title: 'Mi gato tomó agua por primera vez en días', channel: 'Michi Diario', views: '2,1 M de vistas', ago: 'hace 2 años', dur: '5:16', d: 'Así reaccionó con la fuente nueva.', th: { t: '', bg: ['#facc15', '#ca8a04'], m: 'ana', glow: 1 } },
    { title: 'Cuánta agua necesita un perro por día', channel: 'Vet en Casa', views: '58 mil vistas', ago: 'hace 10 meses', dur: '6:05', d: 'La cuenta según el peso y la temperatura.', th: { t: 'Cuánta agua', bg: ['#0ea5e9', '#0369a1'], m: 'cara', side: 'l', skin: '#8d5a3b', hair: '#111' } },
  ],
};
const CHIPS = { cafe: ['Todos', 'Café', 'Recetas', 'En vivo', 'Nuevos para ti'], velas: ['Todos', 'Manualidades', 'Emprender', 'Decoración', 'Nuevos para ti'], mascotas: ['Todos', 'Gatos', 'Perros', 'Veterinaria', 'Nuevos para ti'] };
const TOGGLES = [['hl', 'Resaltar el mío'], ['gray', 'Blanco y negro'], ['squint', 'Entrecerrar los ojos'], ['progress', 'Visto a medias'], ['zones', 'Zonas tapadas']];

const cv = document.createElement('canvas').getContext('2d');
const width = (s, font) => { cv.font = font; return cv.measureText(s).width; };

// Reparte el título en líneas como lo haría el navegador y corta con «…» si no entra
function fit(text, font, w, max) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines = [''];
  for (let k = 0; k < words.length; k++) {
    const li = lines.length - 1;
    const test = lines[li] ? `${lines[li]} ${words[k]}` : words[k];
    if (width(test, font) <= w || !lines[li]) { lines[li] = test; continue; }
    if (lines.length === max) {
      let last = lines[li];
      while (last && width(`${last}…`, font) > w) last = last.slice(0, -1);
      lines[li] = `${last.replace(/[\s,.;:|·–-]+$/, '')}…`;
      return { lines, cut: true, shown: lines.join(' ').slice(0, -1) };
    }
    lines.push(words[k]);
  }
  return { lines, cut: false, shown: lines.join(' ') };
}

// Texto grande de la miniatura: busca el tamaño más grande que entra en la caja
function thumbLines(text, boxW, boxH) {
  const words = text.toLocaleUpperCase('es').split(/\s+/).filter(Boolean);
  if (!words.length) return { lines: [], size: 0 };
  let best = null;
  for (let size = 46; size >= 12; size -= 2) {
    const f = `700 ${size}px Inter, Arial, sans-serif`;
    const lines = [];
    let cur = '';
    for (const w of words) { const t = cur ? `${cur} ${w}` : w; if (width(t, f) <= boxW || !cur) cur = t; else { lines.push(cur); cur = w; } }
    if (cur) lines.push(cur);
    best = { lines, size };
    if (lines.every((l) => width(l, f) <= boxW) && lines.length * size * 1.06 <= boxH) return best;
  }
  return best;
}

let uid = 0;
const face = (cx, s) => `<g><path d="M${cx - 72} 182c0-46 32-68 72-68s72 22 72 68z" fill="${s.shirt || 'rgba(0,0,0,.42)'}"/><rect x="${cx - 14}" y="104" width="28" height="24" fill="${s.skin || '#f1c6a3'}"/><ellipse cx="${cx}" cy="78" rx="40" ry="46" fill="${s.skin || '#f1c6a3'}"/><path d="M${cx - 42} 74c0-36 18-54 42-54s42 18 42 54c-8-17-22-25-42-25s-34 8-42 25z" fill="${s.hair || '#3b2417'}"/><ellipse cx="${cx - 15}" cy="78" rx="5" ry="6.5" fill="#1b1b1b"/><ellipse cx="${cx + 15}" cy="78" rx="5" ry="6.5" fill="#1b1b1b"/><path d="M${cx - 25} 62q9-8 18-3M${cx + 7} 59q9-5 18 3" stroke="#2a1a10" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="${cx}" cy="104" rx="9" ry="11" fill="#5b1d1d"/></g>`;
const chart = (x0, c) => `<g fill="${c}"><rect x="${x0}" y="112" width="26" height="50" rx="4" opacity=".7"/><rect x="${x0 + 36}" y="86" width="26" height="76" rx="4" opacity=".85"/><rect x="${x0 + 72}" y="54" width="26" height="108" rx="4"/></g><path d="M${x0 - 6} 98l42-27 30 14 42-40" stroke="#facc15" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

function thumbSVG(s, text) {
  const id = `mnG${++uid}`;
  const side = s.side || 'r';
  const hasM = !!s.m;
  const box = hasM ? { x: side === 'r' ? 16 : 304, w: 170, a: side === 'r' ? 'start' : 'end' } : { x: 160, w: 288, a: 'middle' };
  const { lines, size } = thumbLines(text || '', box.w, 156);
  const lh = size * 1.06, y0 = 90 - (lines.length * lh) / 2 + size * 0.8;
  const mx = side === 'r' ? 236 : 84;
  let motif = '';
  if (s.m === 'cara') motif = face(mx, s);
  else if (s.m === 'grafico') motif = chart(mx - 52, s.gc || '#ffffff');
  else if (s.m) { const ms = s.ms || 172; motif = `<use href="#p-${s.m}" x="${side === 'r' ? 318 - ms : 2}" y="${(180 - ms) / 2 + 6}" width="${ms}" height="${ms}"/>`; }
  const txt = lines.length ? `<text font-family="Inter, Arial, sans-serif" font-weight="700" font-size="${size}" fill="${s.tc || '#ffffff'}" stroke="${s.sc || '#111111'}" stroke-width="${size * (s.sw ?? 0.15)}" stroke-linejoin="round" paint-order="stroke" text-anchor="${box.a}">${lines.map((l, i) => `<tspan x="${box.x}" y="${(y0 + i * lh).toFixed(1)}">${esc(l)}</tspan>`).join('')}</text>` : '';
  return `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.bg[0]}"/><stop offset="1" stop-color="${s.bg[1]}"/></linearGradient></defs><rect width="320" height="180" fill="url(#${id})"/>${s.glow ? `<circle cx="${mx}" cy="92" r="92" fill="#ffffff" opacity=".2"/>` : ''}${motif}${txt}</svg>`;
}

const AV = ['#7c3aed', '#0e7490', '#b45309', '#be123c', '#15803d', '#1d4ed8', '#9333ea', '#c2410c'];
const avatar = (name, sm) => {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `<span class="mn-av${sm ? ' sm' : ''}" style="background:${AV[h % AV.length]}" aria-hidden="true">${esc((name.trim()[0] || 'T').toUpperCase())}</span>`;
};
const kebab = '<span class="mn-k" aria-hidden="true"><svg viewBox="0 0 4 16"><circle cx="2" cy="2" r="1.7"/><circle cx="2" cy="8" r="1.7"/><circle cx="2" cy="14" r="1.7"/></svg></span>';

function boldWords(text, kw) {
  const keys = norm(kw).split(/\s+/).filter((w) => w.length >= 3);
  if (!keys.length) return esc(text);
  const n = norm(text);
  const mark = new Array(text.length).fill(false);
  for (const k of keys) { let i = n.indexOf(k); while (i >= 0) { for (let j = i; j < i + k.length; j++) mark[j] = true; i = n.indexOf(k, i + k.length); } }
  let out = '', open = false;
  for (let i = 0; i < text.length; i++) {
    if (mark[i] && !open) { out += '<b>'; open = true; }
    if (!mark[i] && open) { out += '</b>'; open = false; }
    out += esc(text[i]);
  }
  return open ? `${out}</b>` : out;
}

export default function miniatura(root) {
  css('miniatura', `
  .mn-pre { margin-bottom: 16px; }
  .mn-l { font-size: 14px; color: var(--muted); margin-right: 4px; }
  .mn-g { display: grid; grid-template-columns: minmax(0, 1fr); gap: 22px; }
  .mn-side { order: -1; }
  @container (min-width: 980px) {
    .mn-g { grid-template-columns: minmax(0, .78fr) minmax(0, 1.22fr); align-items: start; }
    .mn-side { order: 0; position: sticky; top: 84px; }
  }
  .mn-tabs { margin-bottom: 10px; }
  .mn-tabs .seg { flex-wrap: wrap; }
  .mn-tg { gap: 6px; margin-bottom: 12px; }
  .mn-tg .chip { min-height: 34px; padding: 0 12px; font-size: 13.5px; }
  .mn-up { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 14px; margin-bottom: 14px; border-radius: 12px; border: 1.5px dashed var(--rule-2); background: var(--bg); }
  .mn-up.drag { border-color: var(--red); }
  .mn-up small { flex-basis: 100%; font-size: 13.5px; color: var(--muted); }
  .mn-cnt { font-size: 13.5px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .mn-cnt.bad { color: var(--red-ink); font-weight: 650; }
  .mn-lab { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; }
  .mn-more { margin: 4px 0 0; }
  .mn-more summary { cursor: pointer; font-weight: 600; font-size: 15px; min-height: 40px; display: flex; align-items: center; }
  .mn-more .grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 12px; }
  @container (max-width: 520px) { .mn-more .grid3 { grid-template-columns: 1fr; } }
  .mn-score { margin-top: 18px; }
  .mn-score p { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; margin: 0 0 6px; }
  .mn-score strong { font-size: 26px; line-height: 1; }
  .mn-score span { font-size: 15px; color: var(--ink-2); }
  .mn-stage { position: relative; overflow: hidden; border-radius: 14px; background: var(--serp-bg); box-shadow: inset 0 0 0 1px var(--rule); }
  .mn-stage.phone { max-width: 390px; margin: 0 auto; border-radius: 26px; box-shadow: inset 0 0 0 1px var(--rule), 0 0 0 6px var(--panel); }
  .mn-stage.narrow { max-width: 434px; margin: 0 auto; }
  .mn-scr { position: absolute; left: 0; top: 0; transform-origin: 0 0; font-family: ${FONT}; color: var(--serp-u); text-align: left; }
  .mn-scr p { margin: 0; max-width: none; }
  .mn-th { position: relative; aspect-ratio: 16 / 9; overflow: hidden; background: #0b0b0b; border-radius: 12px; }
  .mn-th > svg, .mn-th > img { position: absolute; inset: 0; width: 100%; height: 100%; display: block; max-width: none; }
  .mn-th > img { object-fit: contain; }
  .mn-d { position: absolute; right: 6px; bottom: 6px; padding: 1px 4px; border-radius: 4px; background: rgba(0, 0, 0, .8); color: #fff; font: 500 12px/18px ${FONT}; }
  .mn-pb { position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: rgba(255, 255, 255, .55); }
  .mn-pb i { display: block; width: 46%; height: 100%; background: #ff0033; }
  .mn-z { position: absolute; display: grid; place-items: center; padding: 2px; background: repeating-linear-gradient(135deg, rgba(227, 18, 11, .6) 0 5px, rgba(227, 18, 11, .25) 5px 10px); box-shadow: inset 0 0 0 1.5px #e3120b; color: #fff; font: 700 10px/1.1 ${FONT}; text-align: center; text-shadow: 0 1px 2px #000; }
  .mn-z.du { right: 0; bottom: 0; width: 26%; height: 22%; }
  .mn-z.ic { right: 0; top: 0; width: 15%; height: 42%; }
  .mn-z.pb { left: 0; bottom: 0; width: 74%; height: 6%; }
  .mn-gray .you .mn-th > :is(svg, img) { filter: grayscale(1); }
  .mn-squint .mn-scr { filter: blur(2.4px); }
  .mn-scr .you { position: relative; }
  .mn-hl .you::after { content: ""; position: absolute; inset: -6px; z-index: 3; border-radius: 16px; box-shadow: 0 0 0 2px var(--red); pointer-events: none; }
  .mn-hl .L-movil .you::after { inset: 0; border-radius: 0; box-shadow: inset 0 0 0 3px var(--red); }
  .mn-av { width: 36px; height: 36px; border-radius: 50%; flex: none; display: grid; place-items: center; color: #fff; font: 500 15px/1 ${FONT}; }
  .mn-av.sm { width: 24px; height: 24px; font-size: 11px; }
  .mn-k { width: 24px; flex: none; display: grid; justify-items: center; padding-top: 3px; color: var(--serp-u); }
  .mn-k svg { width: 4px; height: 16px; fill: currentColor; }
  .mn-t { font-weight: 500; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow-wrap: anywhere; }
  .mn-s { color: var(--serp-d); }
  .L-movil .mn-chips { display: flex; gap: 8px; padding: 12px; overflow: hidden; }
  .L-movil .mn-chips span { flex: none; padding: 6px 12px; border-radius: 8px; background: color-mix(in srgb, var(--serp-u) 9%, transparent); font: 500 14px/20px ${FONT}; }
  .L-movil .mn-chips span:first-child { background: var(--serp-u); color: var(--serp-bg); }
  .L-movil .mn-c { padding-bottom: 20px; }
  .L-movil .mn-th { border-radius: 0; }
  .L-movil .mn-m { display: flex; gap: 12px; padding: 12px 12px 0; }
  .L-movil .mn-tx { width: 286px; }
  .L-movil .mn-t { font-size: 15px; line-height: 21px; }
  .L-movil .mn-s { font-size: 12px; line-height: 17px; margin-top: 3px; }
  .L-inicio, .L-busqueda, .L-sugeridos { padding: 16px; }
  .L-inicio .mn-grid { display: grid; grid-template-columns: repeat(3, 309px); gap: 34px 16px; }
  .L-inicio .mn-m { display: flex; gap: 12px; padding-top: 12px; }
  .L-inicio .mn-tx { width: 237px; }
  .L-inicio .mn-t { font-size: 16px; line-height: 22px; }
  .L-inicio .mn-s { font-size: 14px; line-height: 20px; }
  .L-inicio .mn-tx .mn-s:first-of-type { margin-top: 4px; }
  .L-busqueda .mn-q { display: flex; align-items: center; gap: 10px; height: 40px; padding: 0 16px; margin: 0 0 20px; border-radius: 20px; box-shadow: inset 0 0 0 1px var(--rule-2); font-size: 16px; }
  .L-busqueda .mn-q .ico { color: var(--serp-d); }
  .L-busqueda .mn-sr { display: flex; gap: 16px; margin-bottom: 16px; }
  .L-busqueda .mn-sr .mn-th { width: 360px; flex: none; }
  .L-busqueda .mn-sx { width: 584px; }
  .L-busqueda .mn-t { font-size: 18px; line-height: 26px; font-weight: 400; }
  .L-busqueda .mn-s { font-size: 12px; line-height: 18px; }
  .L-busqueda .mn-ch { display: flex; align-items: center; gap: 8px; margin: 12px 0; font-size: 12px; color: var(--serp-d); }
  .L-busqueda .mn-ds { font-size: 12px; line-height: 18px; color: var(--serp-d); overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
  .L-busqueda .mn-ds b { color: var(--serp-u); font-weight: 500; }
  .L-sugeridos .mn-sg { display: flex; gap: 8px; margin-bottom: 8px; }
  .L-sugeridos .mn-sg .mn-th { width: 168px; flex: none; border-radius: 8px; }
  .L-sugeridos .mn-sgx { width: 226px; }
  .L-sugeridos .mn-t { font-size: 14px; line-height: 20px; }
  .L-sugeridos .mn-s { font-size: 12px; line-height: 18px; }
  .L-sugeridos .mn-s:first-of-type { margin-top: 4px; }
  .L-sugeridos .mn-d { right: 4px; bottom: 4px; font-size: 11px; line-height: 16px; }
  .L-sugeridos .mn-z { font-size: 8px; }
  `);

  const saved = store.get('herr-miniatura', null);
  const st = { lay: 'movil', pos: 1, tg: { hl: true }, preset: 'martinMal', ...PRESETS.martinMal, ...(saved || {}) };
  let img = null; // { url, w, h, stats }

  root.innerHTML = `
  <div class="row mn-pre" role="group" aria-label="Cargar un ejemplo"><span class="mn-l">Ejemplos:</span>${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="chip" data-p="${k}">${esc(p.label)}</button>`).join('')}</div>
  <div class="mn-g">
    <div class="mn-form">
      <div class="mn-up" id="mn-up">
        <label class="btn btn-s" for="mn-file">${icon('upload')}Subir tu miniatura</label>
        <input type="file" id="mn-file" class="sr" accept="image/*">
        <button type="button" class="btn btn-s" id="mn-rm" hidden>${icon('x')}Quitar</button>
        <small id="mn-upn">JPG o PNG, idealmente de 1280 × 720. También puedes arrastrarla aquí. La imagen no sale de tu computadora.</small>
      </div>
      <div class="fld"><div class="mn-lab"><label for="mn-t">Título del video</label><span class="mn-cnt" id="mn-tc"></span></div><input id="mn-t" maxlength="140" autocomplete="off"></div>
      <div class="fld"><label for="mn-x">Texto que lleva la miniatura <small>(para revisar que no repita el título)</small></label><input id="mn-x" maxlength="80" autocomplete="off"></div>
      <div class="grid2">
        <div class="fld"><label for="mn-c">Nombre del canal</label><input id="mn-c" maxlength="60" autocomplete="off"></div>
        <div class="fld"><label for="mn-k">Lo que busca la gente</label><input id="mn-k" maxlength="80" autocomplete="off"></div>
      </div>
      <details class="mn-more"><summary>Duración, vistas, fecha y descripción</summary>
        <div class="grid3">
          <div class="fld"><label for="mn-dur">Duración</label><input id="mn-dur" maxlength="8"></div>
          <div class="fld"><label for="mn-v">Vistas</label><input id="mn-v" maxlength="30"></div>
          <div class="fld"><label for="mn-a">Antigüedad</label><input id="mn-a" maxlength="30"></div>
        </div>
        <div class="fld"><label for="mn-ds">Comienzo de la descripción <small>(se ve en la búsqueda)</small></label><textarea id="mn-ds" rows="3" maxlength="400"></textarea></div>
      </details>
      <div class="mn-score"><p><strong id="mn-n"></strong><span id="mn-lbl"></span></p><div class="meter" id="mn-m"><i></i></div></div>
      <ul class="checks" id="mn-ch"></ul>
    </div>
    <div class="mn-side">
      <div class="row mn-tabs"><div class="seg" role="group" aria-label="Dónde se ve">${Object.entries(L).map(([k, l]) => `<button type="button" data-lay="${k}">${icon(l.i)}${l.n}</button>`).join('')}</div></div>
      <div class="row mn-tg" role="group" aria-label="Pruebas">${TOGGLES.map(([k, n]) => `<button type="button" class="chip" data-tg="${k}">${n}</button>`).join('')}<button type="button" class="chip" id="mn-mix">${icon('replay')}Mezclar</button></div>
      <div class="mn-stage" id="mn-stage" role="img"><div class="mn-scr" id="mn-scr"></div></div>
    </div>
  </div>
  <p class="ex">Maquetas aproximadas, sin marcas, con medidas parecidas a las reales. Los canales, los videos y las cifras son ficticios. En el ejemplo, el texto de la miniatura se dibuja en mayúsculas.</p>`;

  const I = { t: $('#mn-t', root), x: $('#mn-x', root), c: $('#mn-c', root), k: $('#mn-k', root), dur: $('#mn-dur', root), v: $('#mn-v', root), a: $('#mn-a', root), ds: $('#mn-ds', root) };
  const stage = $('#mn-stage', root), scr = $('#mn-scr', root);
  const fill = () => { I.t.value = st.title; I.x.value = st.thumbText; I.c.value = st.channel; I.k.value = st.kw; I.dur.value = st.dur; I.v.value = st.views; I.a.value = st.ago; I.ds.value = st.desc; };
  fill();

  const mine = () => ({ you: true, title: st.title.trim() || 'Escribe el título de tu video', channel: st.channel.trim() || 'Tu canal', views: st.views, ago: st.ago, dur: st.dur.trim() || '10:00', d: st.desc });
  const thumb = (it) => {
    const own = it.you ? (img ? `<img src="${img.url}" alt="">` : thumbSVG(PRESETS[st.preset]?.th || PRESETS.martin.th, st.thumbText)) : thumbSVG(it.th, it.th.t);
    const zones = it.you && st.tg.zones ? `<span class="mn-z pb" title="Barra de progreso"></span><span class="mn-z du">Duración</span>${st.lay !== 'movil' ? '<span class="mn-z ic">Íconos</span>' : ''}` : '';
    return `<div class="mn-th">${own}${it.you && st.tg.progress ? '<span class="mn-pb"><i></i></span>' : ''}<span class="mn-d">${esc(it.dur)}</span>${zones}</div>`;
  };
  const tl = (it) => `<p class="mn-t" data-full="${esc(it.title)}">${esc(it.title)}</p>`;

  function layoutHTML() {
    const comp = NICHES[PRESETS[st.preset]?.niche || 'cafe'];
    const me = mine();
    if (st.lay === 'movil') {
      return `<div class="mn-chips" aria-hidden="true">${CHIPS[PRESETS[st.preset]?.niche || 'cafe'].map((c) => `<span>${c}</span>`).join('')}</div>
        ${[me, comp[0], comp[1]].map((it) => `<div class="mn-c${it.you ? ' you' : ''}">${thumb(it)}<div class="mn-m">${avatar(it.channel)}<div class="mn-tx">${tl(it)}<p class="mn-s">${esc(it.channel)} · ${esc(it.views)} · ${esc(it.ago)}</p></div>${kebab}</div></div>`).join('')}`;
    }
    if (st.lay === 'inicio') {
      const items = comp.slice(0, 5);
      items.splice(Math.min(5, st.pos), 0, me);
      return `<div class="mn-grid">${items.map((it) => `<div class="mn-c${it.you ? ' you' : ''}">${thumb(it)}<div class="mn-m">${avatar(it.channel)}<div class="mn-tx">${tl(it)}<p class="mn-s">${esc(it.channel)}</p><p class="mn-s">${esc(it.views)} • ${esc(it.ago)}</p></div>${kebab}</div></div>`).join('')}</div>`;
    }
    if (st.lay === 'busqueda') {
      return `<div class="mn-q">${icon('search')}<span>${esc(st.kw || st.title.split(' ').slice(0, 4).join(' '))}</span></div>
        ${[me, comp[0], comp[1]].map((it) => `<div class="mn-sr${it.you ? ' you' : ''}">${thumb(it)}<div class="mn-sx">${tl(it)}<p class="mn-s">${esc(it.views)} • ${esc(it.ago)}</p><p class="mn-ch">${avatar(it.channel, true)}${esc(it.channel)}</p><p class="mn-ds">${boldWords(it.d || '', st.kw)}</p></div></div>`).join('')}`;
    }
    return [comp[0], me, comp[1], comp[2], comp[3]].map((it) => `<div class="mn-sg${it.you ? ' you' : ''}">${thumb(it)}<div class="mn-sgx">${tl(it)}<p class="mn-s">${esc(it.channel)}</p><p class="mn-s">${esc(it.views)} • ${esc(it.ago)}</p></div></div>`).join('');
  }

  function scale() {
    const lay = L[st.lay];
    const k = Math.min(1, (stage.clientWidth || lay.W) / lay.W);
    scr.style.transform = `scale(${k})`;
    stage.style.height = `${Math.ceil(scr.offsetHeight * k)}px`;
  }

  function checks() {
    const t = st.title.trim(), x = st.thumbText.trim(), nt = norm(t);
    const C = [];
    const m = fit(t, L.movil.tf, L.movil.tw, 2), s = fit(t, L.sugeridos.tf, L.sugeridos.tw, 2);
    const tail = (f) => f.shown.split(' ').slice(-4).join(' ');
    if (!t) C.push([0, 'Escribe el título del video.']);
    else if (t.length > 100) C.push([0, `El título tiene ${t.length} caracteres: YouTube acepta hasta 100.`]);
    else if (t.length < 20) C.push([2, 'Es un título muy corto: aprovecha para decir qué va a encontrar la persona.']);
    if (t && !m.cut && !s.cut) C.push([1, 'El título se lee completo en el celular y entre los sugeridos.']);
    else if (t && m.cut) C.push([0, `En el celular se corta después de «…${tail(m)}». Lleva lo importante al principio.`]);
    else if (t) C.push([2, `Entre los sugeridos de la computadora se corta en «…${tail(s)}». Revisa que lo importante esté antes.`]);
    const kws = norm(st.kw).split(/\s+/).filter((w) => w.length >= 3).map((w) => w.replace(/(es|s)$/, ''));
    if (kws.length && t) {
      const ok = kws.every((w) => nt.includes(w));
      const early = ok && kws.every((w) => nt.indexOf(w) < norm(s.shown).length);
      C.push(ok ? (early ? [1, 'Las palabras que busca la gente aparecen antes de que el título se corte.'] : [0, 'Las palabras que busca la gente quedan después del corte: acércalas al principio.']) : [0, 'El título no incluye lo que busca la gente. Para un video de búsqueda, úsalo tal cual o muy parecido.']);
    }
    const words = t.split(/\s+/).filter((w) => /\p{L}{3,}/u.test(w));
    const caps = words.filter((w) => w === w.toLocaleUpperCase('es') && /\p{Lu}/u.test(w)).length;
    if (t) C.push(caps >= 3 || (words.length > 2 && caps === words.length) ? [0, 'Demasiadas palabras en mayúsculas: deja una o dos como mucho, las que tengan más fuerza.'] : [1, 'Mayúsculas con moderación.']);
    const emojis = (t.match(/\p{Extended_Pictographic}/gu) || []).length;
    if (emojis > 2) C.push([0, `Tiene ${emojis} emojis: con uno alcanza, y que no parta una palabra clave.`]);
    if (st.channel.trim().length >= 4 && nt.includes(norm(st.channel.trim()))) C.push([0, 'Quita el nombre del canal: ya aparece debajo del título y te quita espacio.']);
    if (/(?<!(?:cómo|como|así|asi|qué|que)\s+¿?)¿?funciona\s*\?\s*\)?\s*$/i.test(t)) C.push([0, 'Una promesa en duda («¿funciona?») resta clics: afirma lo que el video demuestra.']);
    if (/\d/.test(t)) C.push([1, 'Lleva un número concreto: ayuda a anticipar qué vas a encontrar.']);
    const xw = norm(x).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 3);
    if (!x) C.push([2, 'La miniatura no lleva texto: está bien si la imagen se entiende sola.']);
    else {
      const rep = xw.length ? xw.filter((w) => nt.includes(w)).length / xw.length : 0;
      C.push(rep >= 0.6 ? [0, 'La miniatura repite el título. Úsala para sumar algo: una emoción, un resultado, una pregunta.'] : [1, 'La miniatura no repite el título: los dos se complementan.']);
      const nw = x.split(/\s+/).filter(Boolean).length;
      C.push(nw > 4 ? [0, `La miniatura lleva ${nw} palabras: se mira en un segundo, deja 3 o 4 como máximo.`] : [1, 'Pocas palabras en la miniatura: se leen de un vistazo.']);
      const nx = x.match(/\d+/g), ntn = t.match(/\d+/g);
      if (nx && ntn && !nx.every((d) => ntn.includes(d))) C.push([0, 'Los números de la miniatura y del título no coinciden: genera desconfianza.']);
    }
    if (img) {
      const r = img.w / img.h;
      C.push(Math.abs(r - 16 / 9) > 0.03 ? [0, `Tu imagen mide ${img.w} × ${img.h} y no es 16:9: aparecerá con franjas negras o recortada. Usa 1280 × 720.`] : [1, `Proporción 16:9 (${img.w} × ${img.h}).`]);
      if (img.w < 640) C.push([0, 'La imagen es muy chica: usa al menos 1280 × 720 para que se vea nítida.']);
      else if (img.w < 1280) C.push([2, 'Funciona, pero con 1280 × 720 se verá más nítida en pantallas grandes.']);
      const S = img.stats;
      if (S) {
        if (S.sd < 0.13) C.push([0, 'Tiene poco contraste: entre otras miniaturas se va a ver apagada.']);
        else C.push([1, 'Buen contraste entre zonas claras y oscuras.']);
        if (S.mean > 0.86) C.push([2, 'Es muy clara: en el modo claro de YouTube se confunde con el fondo. Prueba un borde o un fondo más oscuro.']);
        if (S.mean < 0.12) C.push([2, 'Es muy oscura: en el modo oscuro se pierde con el fondo.']);
        if (S.corner > 0.2) C.push([2, 'Hay mucho detalle en la esquina inferior derecha: ahí va la duración del video. Mira la prueba «Zonas tapadas».']);
      }
    } else C.push([2, 'Estás viendo una miniatura de ejemplo. Sube la tuya para revisar proporción, contraste y la esquina de la duración.']);

    const ev = C.filter((c) => c[0] !== 2), ok = ev.filter((c) => c[0] === 1).length;
    $('#mn-n', root).textContent = `${ok} de ${ev.length}`;
    $('#mn-lbl', root).textContent = ok === ev.length ? 'Muy bien: título y miniatura trabajan juntos.' : ok >= ev.length * 0.7 ? 'Va bien, pero hay detalles para mejorar.' : 'Hay bastante para mejorar.';
    const mt = $('#mn-m', root);
    mt.classList.toggle('bad', ok < ev.length * 0.5);
    mt.classList.toggle('warn', ok >= ev.length * 0.5 && ok < ev.length);
    mt.querySelector('i').style.width = `${ev.length ? (ok / ev.length) * 100 : 0}%`;
    $('#mn-ch', root).innerHTML = C.map(([c, tx]) => `<li class="${c === 1 ? '' : c === 0 ? 'no' : 'tip'}">${esc(tx)}</li>`).join('');
    const tc = $('#mn-tc', root);
    tc.textContent = `${t.length} de 100`;
    tc.classList.toggle('bad', t.length > 100);
  }

  function render() {
    Object.assign(st, { title: I.t.value, thumbText: I.x.value, channel: I.c.value, kw: I.k.value, dur: I.dur.value, views: I.v.value, ago: I.a.value, desc: I.ds.value });
    const lay = L[st.lay];
    scr.className = `mn-scr L-${st.lay}`;
    scr.style.width = `${lay.W}px`;
    scr.innerHTML = layoutHTML();
    $$('.mn-t', scr).forEach((el) => { el.textContent = fit(el.dataset.full, lay.tf, lay.tw, 2).lines.join(' '); });
    stage.classList.toggle('phone', st.lay === 'movil');
    stage.classList.toggle('narrow', st.lay === 'sugeridos');
    ['hl', 'gray', 'squint'].forEach((k) => stage.classList.toggle(`mn-${k}`, !!st.tg[k]));
    stage.setAttribute('aria-label', `Vista previa en ${lay.n.toLowerCase()}: tu video «${st.title.trim()}» junto a otros videos del mismo tema.`);
    $$('[data-lay]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lay === st.lay)));
    $$('[data-tg]', root).forEach((b) => b.setAttribute('aria-pressed', String(!!st.tg[b.dataset.tg])));
    $$('[data-p]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.p === st.preset)));
    $('#mn-mix', root).hidden = st.lay !== 'inicio';
    scale();
    checks();
    const { lay: l, pos, tg, preset, title, thumbText, channel, kw, dur, views, ago, desc } = st;
    store.set('herr-miniatura', { lay: l, pos, tg, preset, title, thumbText, channel, kw, dur, views, ago, desc });
  }

  // Imagen propia: se lee en el navegador y nunca se envía
  function analyze(im) {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 36;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(im, 0, 0, 64, 36);
    const d = x.getImageData(0, 0, 64, 36).data;
    const lum = (i) => (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
    const stat = (x0, y0, x1, y1) => {
      let s = 0, s2 = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) { const l = lum((yy * 64 + xx) * 4); s += l; s2 += l * l; n++; }
      const m = s / n;
      return { mean: m, sd: Math.sqrt(Math.max(0, s2 / n - m * m)) };
    };
    const all = stat(0, 0, 64, 36);
    return { mean: all.mean, sd: all.sd, corner: stat(47, 28, 64, 36).sd };
  }
  const note = $('#mn-upn', root), defNote = note.textContent;
  function load(f) {
    if (!f || !f.type.startsWith('image/')) { note.textContent = 'Ese archivo no es una imagen. Prueba con un JPG o un PNG.'; return; }
    const url = URL.createObjectURL(f);
    const im = new Image();
    im.onload = () => {
      if (img) URL.revokeObjectURL(img.url);
      let stats = null;
      try { stats = analyze(im); } catch { /* sin análisis */ }
      img = { url, w: im.naturalWidth, h: im.naturalHeight, stats };
      note.textContent = `${f.name} · ${img.w} × ${img.h}. No sale de tu computadora.`;
      $('#mn-rm', root).hidden = false;
      render();
    };
    im.onerror = () => { URL.revokeObjectURL(url); note.textContent = 'No pude leer esa imagen. Prueba con otra.'; };
    im.src = url;
  }
  $('#mn-file', root).addEventListener('change', (e) => { load(e.target.files[0]); e.target.value = ''; });
  $('#mn-rm', root).addEventListener('click', () => { if (img) URL.revokeObjectURL(img.url); img = null; note.textContent = defNote; $('#mn-rm', root).hidden = true; render(); });
  const up = $('#mn-up', root);
  [up, stage].forEach((el) => {
    el.addEventListener('dragover', (e) => { e.preventDefault(); up.classList.add('drag'); });
    el.addEventListener('dragleave', () => up.classList.remove('drag'));
    el.addEventListener('drop', (e) => { e.preventDefault(); up.classList.remove('drag'); load(e.dataTransfer.files[0]); });
  });

  $('.mn-form', root).addEventListener('input', debounce(render, 90));
  $$('[data-lay]', root).forEach((b) => b.addEventListener('click', () => { st.lay = b.dataset.lay; render(); }));
  $$('[data-tg]', root).forEach((b) => b.addEventListener('click', () => { st.tg[b.dataset.tg] = !st.tg[b.dataset.tg]; render(); }));
  $('#mn-mix', root).addEventListener('click', () => { let p; do { p = Math.floor(Math.random() * 6); } while (p === st.pos); st.pos = p; render(); });
  $$('[data-p]', root).forEach((b) => b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.p];
    Object.assign(st, { preset: b.dataset.p, title: p.title, thumbText: p.thumbText, channel: p.channel, kw: p.kw, dur: p.dur, views: p.views, ago: p.ago, desc: p.desc });
    fill();
    render();
  }));
  onWidth(stage, () => scale());
  // La letra de las miniaturas puede llegar después: se vuelve a medir
  document.fonts?.ready.then(() => render());
  render();
}
