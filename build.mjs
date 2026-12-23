// Genera el sitio estático en /docs a partir de src/pages/*.html.
// Uso: node build.mjs   (opcional: BASE_URL=https://midominio.com/ node build.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'docs');
const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const BASE_URL = (process.env.BASE_URL || config.baseUrl).replace(/\/?$/, '/');
const LESSON_GROUPS = new Set(['Fundamentos', 'Construir tu web', 'Crecer y medir']);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const stripTags = (s) => s.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');

// 1. Leer páginas
const files = fs.readdirSync(path.join(SRC, 'pages')).filter((f) => f.endsWith('.html')).sort();
const pages = files.map((file) => {
  const raw = fs.readFileSync(path.join(SRC, 'pages', file), 'utf8');
  const m = raw.match(/^<!--\s*(\{[\s\S]*?\})\s*-->/);
  if (!m) throw new Error(`Falta el bloque de metadatos en ${file}`);
  const meta = JSON.parse(m[1]);
  let body = raw.slice(m[0].length).trim();
  // Ids automáticos en h2 y armado del índice de la página
  const toc = [];
  body = body.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/g, (all, attrs = '', inner) => {
    let id = (attrs.match(/id="([^"]+)"/) || [])[1];
    if (!id) { id = slugify(inner); attrs += ` id="${id}"`; }
    toc.push({ id, text: stripTags(inner).trim() });
    return `<h2${attrs}>${inner}</h2>`;
  });
  const words = stripTags(body).split(/\s+/).filter(Boolean).length;
  return { ...meta, file, body, toc, minutes: Math.max(1, Math.round(words / 200)) };
});

// El sitio predica con el ejemplo: avisa si un title o una descripción se pasa de largo
for (const p of pages) {
  if (p.title.length > 60) console.warn(`⚠ title de ${p.title.length} caracteres en ${p.file}`);
  if (p.description.length > 158) console.warn(`⚠ descripción de ${p.description.length} caracteres en ${p.file}`);
}

let n = 0;
for (const p of pages) if (LESSON_GROUPS.has(p.group)) p.lesson = ++n;
const totalLessons = n;

const href = (from, to) => {
  const prefix = from.slug ? '../' : '';
  return to.slug ? `${prefix}${to.slug}/` : (prefix || './');
};
const urlOf = (p) => BASE_URL + (p.slug ? `${p.slug}/` : '');

// 2. Piezas comunes
function sidebar(current) {
  return config.groups.map((g) => {
    const items = pages.filter((p) => p.group === g).map((p) => {
      const cur = p === current ? ' aria-current="page"' : '';
      const num = p.lesson ? `<span class="num">${String(p.lesson).padStart(2, '0')}</span>` : '';
      return `<li><a href="${href(current, p)}"${cur}>${num}<span>${esc(p.nav)}</span></a></li>`;
    }).join('');
    return `<div class="nav-group"><p class="nav-title">${esc(g)}</p><ul>${items}</ul></div>`;
  }).join('');
}

function lessonGrid(current) {
  return `<div class="lesson-grid">${pages.filter((p) => p.lesson).map((p) => `
    <a class="lesson-card" href="${href(current, p)}">
      <span class="lesson-num">Lección ${p.lesson}</span>
      <strong>${esc(p.nav)}</strong>
      <span>${esc(p.summary || p.description)}</span>
      <span class="lesson-time">${p.minutes} min</span>
    </a>`).join('')}</div>`;
}

function jsonLd(p) {
  const crumbs = [{ name: 'Inicio', item: BASE_URL }];
  if (p.slug) crumbs.push({ name: p.nav, item: urlOf(p) });
  const data = [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.item })),
  }];
  if (!p.slug) {
    data.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: config.siteName, url: BASE_URL, inLanguage: config.lang, description: p.description });
  } else {
    data.push({ '@context': 'https://schema.org', '@type': p.lesson ? 'LearningResource' : 'WebPage', name: p.h1 || p.nav, headline: p.h1 || p.nav, description: p.description, inLanguage: config.lang, url: urlOf(p), isPartOf: { '@type': 'WebSite', name: config.siteName, url: BASE_URL } });
  }
  return data.map((d) => `<script type="application/ld+json">${JSON.stringify(d)}</script>`).join('\n');
}

function render(p, i) {
  const prev = pages[i - 1];
  const next = pages[i + 1];
  const b = p.slug ? '../' : '';
  const eyebrow = p.lesson
    ? `Lección ${p.lesson} de ${totalLessons} · ${p.minutes} min de lectura`
    : (p.slug ? `${esc(p.group)} · ${p.minutes} min` : '');
  const crumbs = p.slug
    ? `<nav class="crumbs" aria-label="Migas de pan"><a href="../">Inicio</a><span>›</span><span>${esc(p.group)}</span><span>›</span><span aria-current="page">${esc(p.nav)}</span></nav>`
    : '';
  const toc = p.toc.length > 2 ? `<aside class="toc" aria-label="En esta página"><p class="toc-title">En esta página</p><ul>${p.toc.map((t) => `<li><a href="#${t.id}">${esc(t.text)}</a></li>`).join('')}</ul></aside>` : '<aside class="toc"></aside>';
  const pager = `<nav class="pager" aria-label="Siguiente y anterior">
    ${prev ? `<a class="prev" href="${href(p, prev)}"><span>← Anterior</span><strong>${esc(prev.nav)}</strong></a>` : '<span></span>'}
    ${next ? `<a class="next" href="${href(p, next)}"><span>Siguiente →</span><strong>${esc(next.nav)}</strong></a>` : '<span></span>'}
  </nav>`;
  const body = p.body.replace('<!--LESSON_GRID-->', lessonGrid(p)).replaceAll('{{base}}', b);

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
<meta property="og:image" content="${BASE_URL}assets/og.png">
<meta property="og:locale" content="es_ES">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f7b5f">
<link rel="icon" href="${b}assets/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${b}assets/style.css">
<script>try{var t=localStorage.getItem('tema');if(t)document.documentElement.dataset.tema=t}catch(e){}</script>
${jsonLd(p)}
</head>
<body>
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="top">
  <button class="menu-btn" aria-controls="menu" aria-expanded="false" aria-label="Abrir el menú de lecciones"><span></span><span></span><span></span></button>
  <a class="brand" href="${b || './'}"><img src="${b}assets/favicon.svg" alt="" width="28" height="28"><span>${esc(config.siteName)}</span></a>
  <div class="top-actions">
    <a class="top-link" href="${b}checklist/">Checklist</a>
    <a class="top-link" href="${b}glosario/">Glosario</a>
    <button class="theme-btn" aria-label="Cambiar entre modo claro y oscuro" title="Modo claro / oscuro">◐</button>
  </div>
</header>
<div class="layout">
  <nav class="sidebar" id="menu" aria-label="Lecciones">${sidebar(p)}</nav>
  <main id="contenido" class="${p.slug ? 'page' : 'page home'}">
    ${crumbs}
    ${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ''}
    <article>${body}</article>
    ${pager}
  </main>
  ${toc}
</div>
<footer class="foot">
  <p><strong>${esc(config.siteName)}</strong> · ${esc(config.tagline)}.</p>
  <p>Contenido educativo. Los ejemplos y personajes son ficticios. Las reglas de Google cambian: revisa siempre la <a href="https://developers.google.com/search/docs?hl=es" rel="noopener">documentación oficial de Google Search Central</a>.</p>
</footer>
<script src="${b}assets/app.js" defer></script>
</body>
</html>
`;
}

// 3. Escribir salida
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
fs.cpSync(path.join(SRC, 'assets'), path.join(OUT, 'assets'), { recursive: true });
pages.forEach((p, i) => {
  const dir = p.slug ? path.join(OUT, p.slug) : OUT;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), render(p, i));
});

const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${urlOf(p)}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${BASE_URL}sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, '404.html'), render({ slug: '', title: 'Página no encontrada · SEO para todos', description: 'Esta página no existe.', nav: '404', group: '', body: '<h1>Esta página no existe (error 404)</h1><p class="lead">Es justo lo que pasa cuando borras una URL sin redirigirla. <a href="' + BASE_URL + '">Vuelve al inicio</a>.</p>', toc: [], minutes: 1 }, -1).replace(/href="\.\/"/g, `href="${BASE_URL}"`).replace(/(href|src)="(?!https?:|#|\/|mailto:)/g, `$1="${BASE_URL}`).replace(/<link rel="canonical"[^>]*>\n/, '<meta name="robots" content="noindex">\n'));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

console.log(`Listo: ${pages.length} páginas en /docs (${totalLessons} lecciones) · base ${BASE_URL}`);
