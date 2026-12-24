// Genera el sitio estático en /docs a partir de src/.
// Uso: node build.mjs   (opcional: BASE_URL=https://midominio.com/ node build.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'docs');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const BASE_URL = (process.env.BASE_URL || config.baseUrl).replace(/\/?$/, '/');

// Sello de versión para CSS y JS: cambia solo cuando cambian esos archivos, así nadie
// recibe una mezcla de archivos viejos (guardados en caché) y nuevos después de publicar.
const ASSET_V = (() => {
  const h = crypto.createHash('sha1');
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(js|css)$/.test(e.name)) h.update(e.name).update(fs.readFileSync(p));
  });
  walk(path.join(SRC, 'assets'));
  return h.digest('hex').slice(0, 8);
})();
const LESSON_GROUPS = ['Fundamentos', 'Construir tu web', 'Crecer y medir', 'Especialidades', 'YouTube'];
const WIDE = new Set(['', 'laboratorio', 'plan-90-dias', '404']);

// ---------- Íconos (trazo de 2px, 24×24) ----------
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  check: '<path d="M4.5 12.5 9.5 17.5 19.5 7"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.3 1 2.2h5.2c0-.9.4-1.7 1-2.2A6 6 0 0 0 12 3z"/>',
  flask: '<path d="M9 3h6M10 3v6.5L4.6 18.6A1.6 1.6 0 0 0 6 21h12a1.6 1.6 0 0 0 1.4-2.4L14 9.5V3"/><path d="M7.5 15h9"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5"/>',
  listcheck: '<path d="m3.5 6 1.5 1.5L8 4.5M3.5 12l1.5 1.5L8 10.5M3.5 18l1.5 1.5 3-3"/><path d="M11 6h10M11 12h10M11 18h10"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  replay: '<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5"/><path d="M3.5 3.5v5h5"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  pin: '<path d="M12 21s7-6.1 7-11.5a7 7 0 1 0-14 0C5 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  cart: '<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2.5 3.5h2.4l2.4 11.3a1 1 0 0 0 1 .8h9.3a1 1 0 0 0 1-.8l1.6-7.3H6"/>',
  shield: '<path d="M12 3 4.5 6v5.5c0 4.7 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.8 7.5-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
  sparkle: '<path d="M12 3.5 13.9 9l5.6 2-5.6 2L12 18.5 10.1 13 4.5 11l5.6-2z"/><path d="M19 3v3M17.5 4.5h3"/>',
  link: '<path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M2.5 20h19"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12h.01"/>',
  layers: '<path d="M12 3.5 2.5 8.5 12 13.5l9.5-5z"/><path d="m2.5 12.5 9.5 5 9.5-5"/><path d="m2.5 16.5 9.5 5 9.5-5"/>',
  pen: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="m14.5 7.5 3 3"/>',
  type: '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  bolt: '<path d="M13 2.5 4.5 14H11l-1 7.5L19.5 10H13z"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  money: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  key: '<circle cx="8" cy="15" r="4.5"/><path d="m11.2 11.8 8.8-8.8M17 6l2.5 2.5M14.5 8.5l2 2"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  store: '<path d="M3.5 9.5 5 4h14l1.5 5.5"/><path d="M3.5 9.5a2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.8 0 2.8 2.8 0 0 0 5.6 0"/><path d="M5 12v8h14v-8M10 20v-5h4v5"/>',
  audit: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8M7.8 10.6l1.9 1.9 3.6-3.8"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.2a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.9M12 17h.01"/>',
  tag: '<path d="M3 12.2V4h8.2l9 9-8.2 8.2z"/><circle cx="7.5" cy="8.5" r="1.4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.8 2 8 6"/>',
  cursor: '<path d="M5 3.5 18.5 10l-6 1.8-2.3 6z"/><path d="m12.5 11.8 5 5"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
  hash: '<path d="M5 9h15M4 15h15M10 3 8 21M16 3l-2 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  monitor: '<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
  tree: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
  calc: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6.5h8M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5h.01M8.5 18h.01M12 18h3.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  split: '<path d="M6 3v6a6 6 0 0 0 6 6 6 6 0 0 1 6 6M18 3v6a6 6 0 0 1-6 6"/>',
  drop: '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
  video: '<rect x="3" y="10" width="18" height="10.5" rx="2"/><path d="M3.6 10 2.9 7.4a1.6 1.6 0 0 1 1.1-2l13.5-3.6a1.6 1.6 0 0 1 2 1.1l.7 2.6z"/><path d="m7.2 4.6 2.1 4M12.6 3.2l2.1 3.9"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="m3.5 17.5 5.2-4.6 3.8 3.2 3-2.4 5 3.8"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2H4.5z"/><path d="M10 21h4"/>',
};
const icon = (n, cls = 'ico') => `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;

// Personajes: ilustraciones propias (veterinaria, cafetera italiana, vela)
const PERSONAS = {
  ana: `<g style="fill:var(--slate)"><ellipse cx="24" cy="31.5" rx="10.5" ry="8.5"/><ellipse cx="12.5" cy="20" rx="4.2" ry="5.4" transform="rotate(-22 12.5 20)"/><ellipse cx="19.5" cy="12.5" rx="4.2" ry="5.6" transform="rotate(-6 19.5 12.5)"/><ellipse cx="28.5" cy="12.5" rx="4.2" ry="5.6" transform="rotate(6 28.5 12.5)"/><ellipse cx="35.5" cy="20" rx="4.2" ry="5.4" transform="rotate(22 35.5 20)"/></g><ellipse cx="20.5" cy="28.5" rx="5" ry="2.6" fill="#fff" opacity=".25"/>`,
  martin: `<rect x="22" y="3.5" width="4" height="3.5" rx="1" fill="#3a3f43"/><path d="M14.5 8h19l-1.6 3.5H16.1z" fill="#aab3b9"/><path d="M16.2 11.5h15.6L29 23H19z" fill="#9aa4ab"/><path d="M16.2 11.5l-3.7 1.4 3.2 1.4z" fill="#8a949b"/><rect x="18" y="23" width="12" height="3.2" rx="1" fill="#7d878e"/><path d="M18.4 26.2h11.2L33.5 42h-19z" fill="#9aa4ab"/><path d="M24 11.5h7.8L29 23h-5zM24 26.2h5.6L33.5 42H24z" fill="#000" opacity=".16"/><path d="M17.8 13.2 19.9 21.6M19.4 28 17 39.6" stroke="#fff" stroke-width="1.3" opacity=".45"/><path d="M31.5 13.5h3.8a2.2 2.2 0 0 1 2.2 2.2v4.6a2.2 2.2 0 0 1-2.2 2.2H30" fill="none" stroke="#2b2f32" stroke-width="3" stroke-linecap="round"/><ellipse cx="24" cy="43.3" rx="11" ry="1.6" fill="#000" opacity=".12"/>`,
  sofia: `<path d="M24 4.5c3.2 4.2 4.8 6.8 4.8 9.4a4.8 4.8 0 0 1-9.6 0c0-2.6 1.6-5.2 4.8-9.4z" fill="#f2a600"/><path d="M24 9.8c1.5 2.1 2.2 3.4 2.2 4.6a2.2 2.2 0 0 1-4.4 0c0-1.2.7-2.5 2.2-4.6z" fill="#ffe7a3"/><path d="M24 18.6v3.2" stroke="#3b3b3b" stroke-width="1.6" stroke-linecap="round"/><rect x="12.5" y="21" width="23" height="22.5" rx="4.5" fill="#cfe0e8"/><rect x="14.2" y="25.2" width="19.6" height="16.6" rx="3" fill="#f6ead5"/><rect x="12.5" y="31" width="23" height="6.4" style="fill:var(--red)" opacity=".9"/><rect x="27.5" y="21" width="8" height="22.5" rx="4" fill="#000" opacity=".08"/><path d="M15.6 24.2v15.6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><ellipse cx="24" cy="44.4" rx="12" ry="1.5" fill="#000" opacity=".12"/>`,
};
const persona = (n) => `<svg class="pers" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#p-${n}"/></svg>`;

// ---------- Herramientas ----------
const TOOLS = [
  { id: 'serp', name: 'Simulador de resultados', icon: 'monitor', lesson: 'titulos-y-meta-descripciones', desc: 'Escribe tu title y tu descripción y mira cómo se verían en Google, en escritorio y en móvil, con un puntaje.',
    art: '<rect x="14" y="14" width="132" height="62" rx="8" class="aw"/><circle cx="28" cy="29" r="5" class="ag"/><rect x="38" y="26" width="46" height="6" rx="3" class="ag"/><rect x="22" y="42" width="104" height="8" rx="4" class="a1"/><rect x="22" y="56" width="116" height="5" rx="2.5" class="ag"/><rect x="22" y="65" width="82" height="5" rx="2.5" class="ag"/>' },
  { id: 'intencion', name: 'Clasifica la intención', icon: 'eye', lesson: 'intencion-de-busqueda', desc: 'Un juego con 12 búsquedas reales: ¿la persona quiere aprender, comparar, comprar o ir a un lugar?',
    art: '<rect x="12" y="16" width="58" height="16" rx="8" class="aw"/><rect x="76" y="16" width="70" height="16" rx="8" class="aw"/><rect x="24" y="38" width="64" height="16" rx="8" class="a1"/><rect x="94" y="38" width="44" height="16" rx="8" class="aw"/><rect x="12" y="62" width="136" height="18" rx="5" class="al"/>' },
  { id: 'enlaces', name: 'Laboratorio de enlaces', icon: 'link', lesson: 'arquitectura-web', desc: 'Conecta páginas entre sí y mira en vivo cómo se reparte la fuerza con el algoritmo PageRank.',
    art: '<path d="M80 22 40 52M80 22l40 30M40 52l40 22M120 52 80 74M40 52h80" class="as"/><circle cx="80" cy="22" r="11" class="a1"/><circle cx="40" cy="52" r="8" class="aw"/><circle cx="120" cy="52" r="8" class="aw"/><circle cx="80" cy="74" r="6" class="a2"/>' },
  { id: 'paja', name: 'Detector de relleno', icon: 'scan', lesson: 'redaccion-seo', desc: 'Pega un texto y marca las muletillas, las frases larguísimas y los párrafos eternos. Y los quita por ti.',
    art: '<rect x="16" y="18" width="128" height="6" rx="3" class="ag"/><rect x="16" y="32" width="40" height="6" rx="3" class="a2"/><rect x="62" y="32" width="82" height="6" rx="3" class="ag"/><rect x="16" y="46" width="96" height="6" rx="3" class="ag"/><rect x="16" y="60" width="58" height="6" rx="3" class="ag"/><rect x="80" y="60" width="50" height="6" rx="3" class="a2"/>' },
  { id: 'cls', name: 'Velocidad en cámara lenta', icon: 'bolt', lesson: 'seo-tecnico', desc: 'Una página que salta y una foto que tarda: mira qué son el CLS y el LCP y cómo se arreglan.',
    art: '<rect x="56" y="8" width="48" height="76" rx="9" class="aw"/><rect x="63" y="20" width="34" height="5" rx="2.5" class="ag"/><rect x="63" y="31" width="34" height="18" rx="3" class="a1"/><rect x="63" y="55" width="34" height="9" rx="4.5" class="a2"/><path d="M114 40v22M108 56l6 6 6-6" class="as"/>' },
  { id: 'arbol', name: '¿Indexar o no indexar?', icon: 'tree', lesson: 'seo-tecnico', desc: 'Responde dos o tres preguntas y te digo si usar index, noindex, canonical, una redirección 301 o robots.txt.',
    art: '<rect x="58" y="10" width="44" height="18" rx="5" class="a1"/><rect x="18" y="58" width="44" height="18" rx="5" class="aw"/><rect x="98" y="58" width="44" height="18" rx="5" class="aw"/><path d="M80 28v14M40 58V42h80v16" class="as"/>' },
  { id: 'schema', name: 'Generador de datos estructurados', icon: 'code', lesson: 'seo-tecnico', desc: 'Completa un formulario y copia el JSON-LD de tu producto, negocio local, artículo, preguntas frecuentes o video.',
    art: '<path d="M40 18c-8 0-8 6-8 12s-6 8-6 8 6 2 6 8 0 12 8 12M120 18c8 0 8 6 8 12s6 8 6 8-6 2-6 8 0 12-8 12" class="as"/><rect x="50" y="26" width="36" height="6" rx="3" class="a1"/><rect x="50" y="40" width="60" height="6" rx="3" class="ag"/><rect x="50" y="54" width="46" height="6" rx="3" class="ag"/>' },
  { id: 'gsc', name: 'Buscador de oportunidades', icon: 'trend', lesson: 'search-console', desc: 'Pega tus datos de Search Console y encuentra las búsquedas a punto de subir y los títulos que nadie cliquea.',
    art: '<path d="M18 16c14 40 40 54 124 58" class="as"/><circle cx="34" cy="40" r="4" class="ag"/><circle cx="52" cy="54" r="4" class="a2"/><circle cx="82" cy="58" r="4" class="ag"/><circle cx="104" cy="64" r="4" class="a1"/><circle cx="118" cy="60" r="4" class="a1"/><path d="M18 78h128" class="as"/>' },
  { id: 'canibal', name: 'Asistente de canibalización', icon: 'split', lesson: 'search-console', desc: 'Dos páginas tuyas compiten por la misma búsqueda: te digo cuál conservar y qué hacer con la otra.',
    art: '<path d="M30 16v62" class="as"/><circle cx="30" cy="24" r="7" class="a1"/><circle cx="30" cy="62" r="7" class="a2"/><rect x="46" y="20" width="92" height="8" rx="4" class="ag"/><rect x="46" y="58" width="70" height="8" rx="4" class="ag"/><path d="M118 36v14m-5-5 5 5 5-5" class="as"/>' },
  { id: 'ingresos', name: 'Calculadora de ingresos', icon: 'calc', lesson: 'monetizacion', desc: 'Visitas, clics y comisiones: proyecta cuánto podría ganar tu web mes a mes durante un año.',
    art: '<rect x="22" y="58" width="14" height="20" rx="3" class="a1"/><rect x="44" y="50" width="14" height="28" rx="3" class="a1"/><rect x="66" y="42" width="14" height="36" rx="3" class="a1"/><rect x="88" y="32" width="14" height="46" rx="3" class="a1"/><rect x="110" y="20" width="14" height="58" rx="3" class="a1"/><rect x="110" y="20" width="14" height="12" rx="3" class="a2"/><rect x="88" y="32" width="14" height="9" rx="3" class="a2"/>' },
  { id: 'caida', mod: 'arbol', arg: 'caida', name: 'Diagnóstico de una caída', icon: 'drop', lesson: 'actualizaciones-y-penalizaciones', desc: '¿Bajaron tus visitas? Sigue las preguntas y descarta, en orden, las causas más probables.',
    art: '<path d="M16 22l30 10 24-6 22 26 18 4 34 18" class="as"/><circle cx="92" cy="52" r="6" class="a2"/><rect x="16" y="74" width="128" height="4" rx="2" class="ag"/>' },
  // YouTube
  { id: 'embudo', yt: 1, name: 'Embudo de un video', icon: 'video', lesson: 'youtube-algoritmo', desc: 'Impresiones, clics y minutos vistos: calcula el tiempo de visualización de un video y descubre qué mejora rinde más.',
    art: '<rect x="20" y="12" width="120" height="16" rx="5" class="ag"/><rect x="40" y="36" width="80" height="16" rx="5" class="a1"/><rect x="60" y="60" width="40" height="16" rx="5" class="a2"/>' },
  { id: 'atipicos', yt: 1, name: 'Detector de videos atípicos', icon: 'star', lesson: 'youtube-ideas', desc: 'Pega la lista de videos de un canal y encuentra los que rompieron su promedio: son ideas que ya funcionaron.',
    art: '<rect x="22" y="52" width="12" height="24" rx="3" class="ag"/><rect x="42" y="46" width="12" height="30" rx="3" class="ag"/><rect x="62" y="14" width="12" height="62" rx="3" class="a2"/><rect x="82" y="50" width="12" height="26" rx="3" class="ag"/><rect x="102" y="44" width="12" height="32" rx="3" class="ag"/><rect x="122" y="28" width="12" height="48" rx="3" class="a1"/><path d="M16 49h128" class="as" stroke-dasharray="4 5"/>' },
  { id: 'miniatura', yt: 1, name: 'Simulador de miniaturas', icon: 'image', lesson: 'youtube-titulos-miniaturas', desc: 'Sube tu miniatura y escribe el título: mira cómo se ven en el celular, en la búsqueda y entre otros videos.',
    art: '<rect x="16" y="10" width="92" height="52" rx="6" class="a1"/><rect x="24" y="20" width="42" height="9" rx="3" class="aw"/><rect x="24" y="33" width="28" height="9" rx="3" class="aw"/><circle cx="88" cy="36" r="13" class="a2"/><rect x="85" y="50" width="18" height="7" rx="2" class="ag"/><rect x="16" y="68" width="92" height="6" rx="3" class="ag"/><rect x="16" y="78" width="58" height="5" rx="2.5" class="ag"/><rect x="116" y="10" width="30" height="17" rx="3" class="aw"/><rect x="116" y="32" width="30" height="17" rx="3" class="aw"/><rect x="116" y="54" width="30" height="17" rx="3" class="aw"/>' },
  { id: 'retencion', yt: 1, name: 'Lector de la curva de retención', icon: 'eye', lesson: 'youtube-retencion', desc: 'Dibuja la curva de tu video o elige un ejemplo: marco dónde se va la gente y qué revisar en cada caída.',
    art: '<path d="M18 14c8 16 16 20 32 23s46 6 60 16 18 10 32 20v5H18z" class="ag"/><path d="M18 14c8 16 16 20 32 23s46 6 60 16 18 10 32 20" class="as"/><circle cx="110" cy="53" r="5" class="a2"/><path d="M18 78h124" class="as"/>' },
  { id: 'capitulos', yt: 1, name: 'Editor de descripción y capítulos', icon: 'listcheck', lesson: 'youtube-descripcion-capitulos', desc: 'Escribe la descripción con sus marcas de tiempo: reviso que los capítulos funcionen y te muestro cómo se ven.',
    art: '<rect x="16" y="12" width="128" height="40" rx="6" class="aw"/><rect x="26" y="22" width="72" height="6" rx="3" class="ag"/><rect x="26" y="34" width="48" height="6" rx="3" class="a1"/><rect x="16" y="64" width="26" height="6" rx="3" class="a2"/><rect x="45" y="64" width="34" height="6" rx="3" class="ag"/><rect x="82" y="64" width="22" height="6" rx="3" class="ag"/><rect x="107" y="64" width="37" height="6" rx="3" class="ag"/><circle cx="42" cy="67" r="5" class="a2"/>' },
  { id: 'despegue', yt: 1, mod: 'arbol', arg: 'despegue', name: '¿Por qué no despega mi video?', icon: 'help', lesson: 'youtube-studio', desc: 'Responde unas preguntas con tus datos de YouTube Studio y descubre qué cambiar primero: miniatura, inicio o tema.',
    art: '<rect x="58" y="8" width="44" height="26" rx="7" class="a2"/><path d="M75 15v12l10-6z" class="aw"/><path d="M80 34v10M40 60V48h80v12" class="as"/><rect x="18" y="60" width="44" height="18" rx="5" class="aw"/><rect x="98" y="60" width="44" height="18" rx="5" class="a1"/>' },
];
const toolById = Object.fromEntries(TOOLS.map((t) => [t.id, t]));

// ---------- Utilidades ----------
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const stripTags = (s) => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

// ---------- 1. Leer páginas ----------
const files = fs.readdirSync(path.join(SRC, 'pages')).filter((f) => f.endsWith('.html')).sort();
const pages = files.map((file) => {
  const raw = fs.readFileSync(path.join(SRC, 'pages', file), 'utf8');
  const m = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->/);
  if (!m) throw new Error(`Falta el bloque de metadatos en ${file}`);
  return { ...JSON.parse(m[1]), file, body: raw.slice(m[0].length).trim() };
});
let n = 0;
for (const p of pages) if (LESSON_GROUPS.includes(p.group)) p.lesson = ++n;
const counts = {
  lessons: n,
  tools: TOOLS.length,
  terms: (pages.find((p) => p.slug === 'glosario')?.body.match(/<dt[\s>]/g) || []).length,
};
const fill = (s) => s.replace(/\{\{n\.(lessons|tools|terms)\}\}/g, (_, k) => counts[k]);
for (const p of pages) {
  p.title = fill(p.title); p.description = fill(p.description); if (p.summary) p.summary = fill(p.summary);
  if (p.title.length > 60) console.warn(`⚠ title de ${p.title.length} caracteres en ${p.file}`);
  if (p.description.length > 158) console.warn(`⚠ descripción de ${p.description.length} caracteres en ${p.file}`);
}

const prefixOf = (p) => (p.slug ? '../' : '');
const href = (from, to) => (to.slug ? `${prefixOf(from)}${to.slug}/` : (prefixOf(from) || './'));
const urlOf = (p) => BASE_URL + (p.slug ? `${p.slug}/` : '');
const bySlug = Object.fromEntries(pages.map((p) => [p.slug, p]));

// ---------- 2. Transformar el contenido ----------
function toolBlock(id, arg, b) {
  const t = toolById[id];
  if (!t) throw new Error(`Herramienta desconocida: ${id}`);
  const mod = t.mod || t.id;
  const a = arg || t.arg || '';
  return `<section class="toolbox" id="h-${t.id}" aria-label="${esc(t.name)}">
  <header class="tb-head"><span class="tb-ico">${icon(t.icon)}</span><div><p class="tb-k">Herramienta interactiva</p><h3 class="tb-t">${esc(t.name)}</h3><p class="tb-d">${esc(t.desc)}</p></div></header>
  <div class="tb-body" data-tool="${mod}"${a ? ` data-arg="${a}"` : ''}><p class="tb-load">Cargando la herramienta…</p><noscript><p>Esta herramienta necesita JavaScript activado.</p></noscript></div>
</section>`;
}

function transform(p) {
  const b = prefixOf(p);
  let body = fill(p.body);
  // Título y entradilla pasan a la cabecera de la página
  const hm = body.match(/^<h1>([\s\S]*?)<\/h1>\s*(<p class="lead">([\s\S]*?)<\/p>)?/);
  if (hm) { p.h1html = hm[1]; p.leadhtml = hm[3] || ''; body = body.slice(hm[0].length).trim(); }
  body = body.replace(/<!--TOOL:([a-z]+)(?::([a-z0-9-]+))?-->/g, (_, id, arg) => toolBlock(id, arg, b));
  body = body.replace(/\{\{i:([a-zA-Z]+)\}\}/g, (_, nm) => { if (!ICONS[nm]) throw new Error(`Ícono desconocido ${nm} en ${p.file}`); return icon(nm); });
  body = body.replace(/\{\{p:([a-z]+)\}\}/g, (_, nm) => persona(nm));
  // Gráfico de 100 cuadritos: {{waffle:95}} pinta 95 de la serie principal
  body = body.replace(/\{\{waffle:(\d+)\}\}/g, (_, n) => `<span class="waffle" data-reveal aria-hidden="true">${Array.from({ length: 100 }, (_, i) => `<i${i < +n ? ' class="a"' : ''} style="--i:${i}"></i>`).join('')}</span>`);
  body = body.replaceAll('{{base}}', b);
  // Ids en h2 (índice) y h3
  p.toc = [];
  body = body.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/g, (all, attrs = '', inner) => {
    let id = (attrs.match(/id="([^"]+)"/) || [])[1];
    if (!id) { id = slugify(inner); attrs += ` id="${id}"`; }
    p.toc.push({ id, text: stripTags(inner) });
    return `<h2${attrs}>${inner}</h2>`;
  });
  // Ids en los términos del glosario
  body = body.replace(/<dt>([\s\S]*?)<\/dt>/g, (all, inner) => `<dt id="${slugify(inner)}">${inner}</dt>`);
  const words = stripTags(body.replace(/<section class="toolbox"[\s\S]*?<\/section>/g, '')).split(/\s+/).filter(Boolean).length;
  p.minutes = Math.max(2, Math.round(words / 210));
  p.html = body;
}
pages.forEach(transform);

// ---------- 3. Piezas comunes ----------
const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
${Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('\n')}
${Object.entries(PERSONAS).map(([k, v]) => `<symbol id="p-${k}" viewBox="0 0 48 48">${v}</symbol>`).join('\n')}
</defs></svg>`;

function sidebar(cur) {
  return config.groups.map(({ name }) => {
    const items = pages.filter((p) => p.group === name && p.slug !== '').map((p) => {
      const c = p === cur ? ' aria-current="page"' : '';
      return `<li><a href="${href(cur, p)}" data-slug="${p.slug}"${c}><span class="s-ico">${icon(p.icon || 'doc')}</span><span class="s-t">${esc(p.nav)}</span>${p.lesson ? `<span class="s-ok" title="Completada">${icon('check')}</span>` : ''}</a></li>`;
    }).join('');
    return items ? `<div class="s-g"><p class="s-gt">${esc(name)}</p><ul>${items}</ul></div>` : '';
  }).join('');
}

function lessonIndex(cur) {
  const plan = bySlug['plan-90-dias'];
  return `<div class="lx">${LESSON_GROUPS.map((g) => {
    const grp = config.groups.find((x) => x.name === g);
    // YouTube ocupa una fila entera; su último hueco lleva al plan para canales
    const wide = g === 'YouTube';
    const cta = wide && plan ? `
      <li class="lx-cta"><a href="${href(cur, plan)}#plan-youtube"><span class="lx-ico">${icon('calendar')}</span><span class="lx-tx"><span class="lx-n">Plan de 90 días</span><span class="lx-t">Tu canal, semana a semana</span><span class="lx-s">Qué hacer cada semana, de la primera idea a medir en YouTube Studio.</span></span><span class="lx-go">${icon('arrowR')}</span></a></li>` : '';
    return `<div class="lx-g${wide ? ' lx-wide' : ''}"><h3>${esc(g)}</h3><p class="lx-gd">${esc(grp.desc)}</p><ol>${pages.filter((p) => p.group === g).map((p) => `
      <li><a class="lx-i" href="${href(cur, p)}" data-slug="${p.slug}"><span class="lx-ico">${icon(p.icon || 'doc')}</span><span class="lx-tx"><span class="lx-n">Lección ${p.lesson} · ${p.minutes} min</span><span class="lx-t">${esc(p.nav)}</span><span class="lx-s">${esc(p.summary || '')}</span></span><span class="lx-ok" title="Completada">${icon('check')}</span></a></li>`).join('')}${cta}</ol></div>`;
  }).join('')}</div>`;
}

function toolsGrid(cur, inLab = false) {
  const lab = bySlug.laboratorio;
  const card = (t) => `
    <a class="tg-i" href="${inLab ? `#${t.id}` : `${href(cur, lab)}#${t.id}`}">
      <svg class="tg-art" viewBox="0 0 160 90" aria-hidden="true">${t.art}</svg>
      <span class="tg-t">${esc(t.name)}</span><span class="tg-d">${esc(t.desc)}</span>
    </a>`;
  // Dos grupos. La celda de título (y el enlace final) completan filas de 4 y de 2 columnas.
  const groups = [
    ['search', 'Tu web y Google', 'Para elegir qué escribir, ordenar la web, revisar la parte técnica y medir.', TOOLS.filter((t) => !t.yt)],
    ['video', 'YouTube', 'Para encontrar ideas, probar miniaturas y entender tus estadísticas.', TOOLS.filter((t) => t.yt)],
  ];
  return groups.map(([ic, name, desc, list], i) => `<div class="tg">
    <div class="tg-h"><span class="tg-hi">${icon(ic)}</span><h3>${esc(name)}</h3><p>${esc(desc)}</p><span class="tg-n">${list.length} herramientas</span></div>${list.map(card).join('')}${!inLab && i === groups.length - 1 ? `
    <a class="tg-i tg-all" href="${href(cur, lab)}"><span class="tg-go">${icon('arrowR')}</span><span class="tg-t">Abrir el laboratorio</span><span class="tg-d">Las ${TOOLS.length} herramientas en una sola página, con un índice para saltar de una a otra.</span></a>` : ''}
  </div>`).join('');
}

function labTools(cur) {
  return TOOLS.map((t) => {
    const les = bySlug[t.lesson];
    return `<section class="lab-t" id="${t.id}">
  <div class="lab-h"><span class="tb-ico">${icon(t.icon)}</span><div><h2 id="${t.id}-t">${esc(t.name)}</h2><p>${esc(t.desc)}${les ? ` <a href="${href(cur, les)}">Ver la lección «${esc(les.nav)}» →</a>` : ''}</p></div></div>
  <div class="tb-body" data-tool="${t.mod || t.id}"${t.arg ? ` data-arg="${t.arg}"` : ''}><p class="tb-load">Cargando la herramienta…</p></div>
</section>`;
  }).join('\n');
}

function jsonLd(p) {
  const crumbs = [{ name: 'Inicio', item: BASE_URL }];
  if (p.slug) crumbs.push({ name: p.nav, item: urlOf(p) });
  const data = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })) }];
  if (!p.slug) data.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: config.siteName, url: BASE_URL, inLanguage: config.lang, description: p.description });
  else data.push({ '@context': 'https://schema.org', '@type': p.lesson ? 'LearningResource' : 'WebPage', name: stripTags(p.h1html || p.nav), headline: stripTags(p.h1html || p.nav), description: p.description, inLanguage: config.lang, url: urlOf(p), ...(p.lesson ? { educationalLevel: p.level || 'Principiante', timeRequired: `PT${p.minutes}M`, learningResourceType: 'Lección' } : {}), isPartOf: { '@type': 'WebSite', name: config.siteName, url: BASE_URL } });
  return data.map((d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`).join('\n');
}

const ogFile = (p) => {
  const name = `${p.slug || 'inicio'}.png`;
  return fs.existsSync(path.join(SRC, 'assets', 'og', name)) ? `assets/og/${name}` : 'assets/og.png';
};

function pageHead(p, i) {
  if (!p.slug) return '';
  const lessonTools = (p.html.match(/class="toolbox"/g) || []).length;
  const facts = [
    `${icon('clock')} ${p.minutes} min de lectura`,
    p.level ? `${icon('target')} Nivel ${p.level.toLowerCase()}` : '',
    lessonTools ? `${icon('flask')} ${lessonTools} ${lessonTools > 1 ? 'herramientas' : 'herramienta'}` : '',
  ].filter(Boolean).map((f) => `<span>${f}</span>`).join('');
  const kicker = p.lesson ? `Lección ${p.lesson} de ${counts.lessons} · ${esc(p.group)}` : esc(p.group);
  const sections = p.toc.length > 2 && !WIDE.has(p.slug)
    ? `<nav class="secs" aria-label="Secciones de la página"><div class="scroll">${p.toc.map((t) => `<a href="#${t.id}">${esc(t.text)}</a>`).join('')}</div></nav>` : '';
  return `<header class="phead">
  <nav class="crumbs" aria-label="Migas de pan"><a href="../">Inicio</a><span aria-hidden="true">/</span><span>${esc(p.group)}</span></nav>
  <p class="kicker"><span class="k-ico">${icon(p.icon || 'doc')}</span>${kicker}</p>
  <h1>${p.h1html || esc(p.nav)}</h1>
  ${p.leadhtml ? `<p class="lead">${p.leadhtml}</p>` : ''}
  <p class="facts">${facts}</p>
  ${sections}
</header>`;
}

function lessonEnd(p) {
  if (!p.lesson) return '';
  return `<section class="lend" aria-label="Progreso">
  <button class="done-btn" type="button" data-slug="${p.slug}" aria-pressed="false"><span class="db-box">${icon('check')}</span><span class="db-t">Marcar la lección como completada</span></button>
  <p class="lend-n">Tu progreso se guarda solo en este navegador.</p>
</section>`;
}

function render(p, i) {
  const prev = i > 0 ? pages[i - 1] : null;
  const next = i >= 0 ? pages[i + 1] : pages[0];
  const b = prefixOf(p);
  const layout = WIDE.has(p.slug) ? 'wide' : 'doc';
  const tpl = !p.slug ? 'home' : layout;
  const toc = layout === 'doc' && p.toc.length > 2
    ? `<aside class="toc" aria-label="En esta página"><p class="toc-t">En esta página</p><ul>${p.toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ul></aside>` : '';
  const pager = p.slug && p.slug !== '404' ? `<nav class="pager" aria-label="Anterior y siguiente">
    ${prev ? `<a class="pg-prev" href="${href(p, prev)}"><span>${icon('arrowL')} Anterior</span><strong>${esc(prev.nav)}</strong></a>` : '<span></span>'}
    ${next ? `<a class="pg-next" href="${href(p, next)}"><span>Siguiente ${icon('arrowR')}</span><strong>${esc(next.nav)}</strong></a>` : '<span></span>'}
  </nav>` : '';
  const body = p.html
    .replace('<!--LESSON_INDEX-->', lessonIndex(p))
    .replace('<!--TOOLS_GRID-->', toolsGrid(p, p.slug === 'laboratorio'))
    .replace('<!--LAB_TOOLS-->', labTools(p))
    .replace('<!--LAB_NAV-->', `<nav class="lab-nav" aria-label="Herramientas"><div class="ln-w">${[['ln-web', 'Tu web y Google', TOOLS.filter((t) => !t.yt)], ['ln-yt', 'YouTube', TOOLS.filter((t) => t.yt)]].map(([id, name, list]) => `<p class="lab-nk" id="${id}">${name}</p><ol aria-labelledby="${id}">${list.map((t) => `<li><a href="#${t.id}"><span class="ln-i">${icon(t.icon)}</span><span>${esc(t.name)}</span></a></li>`).join('')}</ol>`).join('')}</div></nav>`);
  const nav = [['laboratorio', 'Laboratorio'], ['plan-90-dias', 'Plan de 90 días'], ['glosario', 'Glosario'], ['checklist', 'Checklist']]
    .map(([s, t]) => `<a href="${b}${s}/"${p.slug === s ? ' aria-current="page"' : ''}>${t}</a>`).join('');
  const firstLesson = pages.find((x) => x.lesson === 1);

  return `<!DOCTYPE html>
<html lang="${config.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${urlOf(p)}">
<meta property="og:type" content="${p.slug ? 'article' : 'website'}">
<meta property="og:site_name" content="${esc(config.siteName)}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${urlOf(p)}">
<meta property="og:image" content="${BASE_URL}${ogFile(p)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:locale" content="es_ES">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#10191e" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${b}assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${b}assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400..700&amp;family=Source+Serif+4:opsz,wght@8..60,600..700&amp;display=swap">
<link rel="stylesheet" href="${b}assets/style.css?v=${ASSET_V}">
${jsonLd(p)}
</head>
<body class="t-${tpl}" data-base="${b}" data-slug="${p.slug}" data-lessons="${counts.lessons}">
${sprite}
<div class="rprog" aria-hidden="true"></div>
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="top">
  <div class="top-in">
    ${layout === 'doc' ? `<button class="menu-btn" type="button" aria-controls="menu" aria-expanded="false" aria-label="Abrir el índice de lecciones">${icon('menu')}</button>` : ''}
    <a class="brand" href="${b || './'}">SEO para todos</a>
    <nav class="top-nav" aria-label="Principal">${nav}</nav>
    <button class="search-btn" type="button" aria-label="Buscar en la guía (Ctrl + K)">${icon('search')}<span>Buscar</span><kbd>Ctrl K</kbd></button>
  </div>
</header>
<div class="wrap w-${tpl}">
  ${layout === 'doc' ? `<nav class="side" id="menu" aria-label="Lecciones"><div class="side-in"><a class="side-home" href="${b || './'}">${icon('arrowL')} Volver al inicio</a>${sidebar(p)}</div></nav>` : ''}
  <main id="contenido" class="main">
    ${pageHead(p, i)}
    ${tpl === 'home' ? `<div class="home">${body}</div>` : `<article class="art">${body}</article>`}
    ${lessonEnd(p)}
    ${pager}
  </main>
  ${toc}
</div>
<footer class="foot">
  <div class="foot-in">
    <div class="f-brand"><a class="brand" href="${b || './'}">SEO para todos</a><p>${esc(config.tagline)}.</p><p class="f-small">Contenido educativo y gratuito. Los personajes, sitios y cifras de los ejemplos son ficticios. Las reglas de los buscadores cambian: consulta siempre la documentación oficial.</p></div>
    <div><p class="f-t">Empieza</p><ul><li><a href="${href(p, firstLesson)}">Lección 1: ${esc(firstLesson.nav)}</a></li><li><a href="${b}plan-90-dias/">Plan de 90 días</a></li><li><a href="${b}checklist/">Checklist SEO</a></li><li><a href="${b}glosario/">Glosario</a></li></ul></div>
    <div><p class="f-t">Laboratorio</p><ul>${TOOLS.slice(0, 6).map((t) => `<li><a href="${b}laboratorio/#${t.id}">${esc(t.name)}</a></li>`).join('')}<li><a href="${b}laboratorio/">Ver las ${counts.tools} herramientas</a></li></ul></div>
    <div><p class="f-t">Fuentes oficiales</p><ul><li><a href="https://developers.google.com/search/docs?hl=es" rel="noopener">Google Search Central</a></li><li><a href="https://search.google.com/search-console" rel="noopener">Google Search Console</a></li><li><a href="https://pagespeed.web.dev/" rel="noopener">PageSpeed Insights</a></li><li><a href="https://status.search.google.com/" rel="noopener">Estado de la Búsqueda de Google</a></li><li><a href="https://support.google.com/youtube/?hl=es" rel="noopener">Ayuda de YouTube</a></li></ul></div>
  </div>
</footer>
<div class="pal" id="pal" hidden>
  <div class="pal-bg" data-close></div>
  <div class="pal-box" role="dialog" aria-modal="true" aria-label="Buscar en la guía">
    <div class="pal-in">${icon('search')}<input id="pal-q" type="search" placeholder="Busca una lección, un término o una herramienta" autocomplete="off" spellcheck="false" aria-controls="pal-res" aria-autocomplete="list"><button class="pal-x" type="button" data-close aria-label="Cerrar">Esc</button></div>
    <div class="pal-res" id="pal-res" role="listbox" aria-label="Resultados"></div>
    <p class="pal-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> para moverte</span><span><kbd>Enter</kbd> para abrir</span><span><kbd>Esc</kbd> para cerrar</span></p>
  </div>
</div>
<script type="module" src="${b}assets/app.js?v=${ASSET_V}"></script>
</body>
</html>
`;
}

// ---------- 4. Escribir salida ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true });
// Las importaciones entre módulos y el índice del buscador llevan el mismo sello
for (const dir of [path.join(OUT, 'assets'), path.join(OUT, 'assets', 'tools')]) {
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.js')) continue;
    const file = path.join(dir, name);
    const before = fs.readFileSync(file, 'utf8');
    const after = before
      .replace(/((?:from\s*|import\()\s*['"`][^'"`]+?\.js)(['"`])/g, `$1?v=${ASSET_V}$2`)
      .replace(/(['"`])search\.json\1/g, `$1search.json?v=${ASSET_V}$1`);
    if (after !== before) fs.writeFileSync(file, after);
  }
}
pages.forEach((p, i) => {
  const dir = p.slug ? path.join(OUT, p.slug) : OUT;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(p, i));
});

// Índice para el buscador (Ctrl K)
const index = [];
for (const p of pages) {
  const u = p.slug ? `${p.slug}/` : '';
  index.push({ k: p.lesson ? 'Lección' : 'Página', t: stripTags(p.h1html || p.nav), s: p.lesson ? `Lección ${p.lesson} · ${p.group}` : p.group, d: `${p.nav} ${p.description || ''}`, u, w: p.lesson ? 3 : 2 });
  for (const t of p.toc) index.push({ k: 'Sección', t: t.text, s: p.nav, u: `${u}#${t.id}`, w: 1 });
}
const glos = bySlug.glosario;
for (const m of glos.html.matchAll(/<dt id="([^"]+)">([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) {
  index.push({ k: 'Glosario', t: stripTags(m[2]), s: stripTags(m[3]).replace(/ Ver lección$/, '').slice(0, 120), u: `glosario/#${m[1]}`, w: 2 });
}
for (const t of TOOLS) index.push({ k: 'Herramienta', t: t.name, s: t.desc, u: `laboratorio/#${t.id}`, w: 3 });
fs.writeFileSync(path.join(OUT, 'search.json'), JSON.stringify(index));

const today = new Date();
const ymd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${urlOf(p)}</loc><lastmod>${ymd}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASE_URL}sitemap.xml\n`);

// 404 con rutas absolutas (puede servirse desde cualquier profundidad)
const p404 = { slug: '404', nav: 'Página no encontrada', group: 'Error', title: 'Página no encontrada · SEO para todos', description: 'Esta página no existe.', toc: [], minutes: 1,
  h1html: 'Esta página no existe', leadhtml: 'Es justo lo que pasa cuando se borra una URL sin redirigirla: un error 404. Usa el buscador o vuelve al inicio.',
  html: `<p><a class="btn btn-p" href="${BASE_URL}">Volver al inicio</a></p>` };
const html404 = render(p404, -1)
  .replace(/(href|src)="\.\.\/"/g, `$1="${BASE_URL}"`)
  .replace(/(href|src)="\.\.\/([^"]*)"/g, `$1="${BASE_URL}$2"`)
  .replace(/data-base="\.\.\/"/, `data-base="${BASE_URL}"`)
  .replace(/<link rel="canonical"[^>]*>\n/, '<meta name="robots" content="noindex">\n')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '');
fs.writeFileSync(path.join(OUT, '404.html'), html404);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

// Metadatos para generar las imágenes sociales (scripts/og.py)
fs.writeFileSync(path.join(ROOT, 'scripts', 'pages.json'), JSON.stringify(pages.map((p) => ({ slug: p.slug || 'inicio', title: stripTags(p.h1html || p.nav), group: p.group, lesson: p.lesson || null, total: counts.lessons })), null, 1));

console.log(`Listo: ${pages.length} páginas · ${counts.lessons} lecciones · ${counts.tools} herramientas · ${counts.terms} términos · base ${BASE_URL}`);
