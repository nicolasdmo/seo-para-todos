// Generador de datos estructurados (JSON-LD) para producto, negocio local, artículo y preguntas frecuentes.
import { $, $$, esc, icon, store, css, copyButton } from '../kit.js?v=32e0e528';

const TYPES = {
  producto: {
    n: 'Producto', i: 'tag',
    f: [
      ['name', 'Nombre del producto', 'Vela de soja Lavanda 200 g', 1], ['description', 'Descripción', 'Vela de soja hecha a mano con aceite esencial de lavanda. Dura 40 horas.'],
      ['image', 'URL de la foto', 'https://velasdelsur.com/img/vela-lavanda.jpg', 1], ['brand', 'Marca', 'Velas del Sur'], ['sku', 'Código (SKU)', 'VS-LAV-200'],
      ['price', 'Precio', '8900', 1], ['currency', 'Moneda', 'ARS', 1, ['ARS', 'USD', 'EUR', 'MXN', 'CLP', 'COP', 'UYU', 'PEN']],
      ['availability', 'Disponibilidad', 'InStock', 1, [['InStock', 'En stock'], ['OutOfStock', 'Agotado'], ['PreOrder', 'Preventa'], ['BackOrder', 'Por encargo']]],
      ['rating', 'Valoración media (1 a 5)', '4.7'], ['reviews', 'Cantidad de reseñas', '86'],
    ],
  },
  local: {
    n: 'Negocio local', i: 'pin',
    f: [
      ['name', 'Nombre del negocio', 'Veterinaria Patitas', 1], ['type', 'Tipo de negocio', 'VeterinaryCare', 1, [['LocalBusiness', 'Negocio local (genérico)'], ['VeterinaryCare', 'Veterinaria'], ['Restaurant', 'Restaurante'], ['Store', 'Tienda'], ['Dentist', 'Dentista'], ['HairSalon', 'Peluquería'], ['AutoRepair', 'Taller mecánico'], ['Bakery', 'Panadería']]],
      ['street', 'Calle y número', 'Bv. Oroño 1234', 1], ['city', 'Ciudad', 'Rosario', 1], ['region', 'Provincia o estado', 'Santa Fe'], ['postal', 'Código postal', '2000'], ['country', 'País (código de 2 letras)', 'AR', 1],
      ['phone', 'Teléfono', '+54 341 555-0100'], ['price', 'Rango de precios', '$$'], ['url', 'Web', 'https://patitasvet.com.ar'],
      ['image', 'URL de una foto del local', 'https://patitasvet.com.ar/img/frente.jpg'], ['hours', 'Horario (formato schema)', 'Mo-Fr 09:00-20:00, Sa 09:00-13:00'],
    ],
  },
  articulo: {
    n: 'Artículo', i: 'doc',
    f: [
      ['headline', 'Título del artículo', 'Cómo limpiar una cafetera italiana paso a paso', 1], ['author', 'Autor', 'Martín Gómez', 1], ['publisher', 'Nombre del sitio', 'Cafeteras en Casa'],
      ['authorUrl', 'Página del autor', 'https://cafeterasencasa.com/sobre-mi/'], ['published', 'Fecha de publicación', '2026-11-03', 1, 'date'], ['modified', 'Última actualización', '2026-12-10', 0, 'date'],
      ['image', 'URL de la imagen principal', 'https://cafeterasencasa.com/img/limpiar-moka.jpg', 1],
    ],
  },
  faq: { n: 'Preguntas frecuentes', i: 'help', f: [] },
  video: {
    n: 'Video', i: 'video',
    f: [
      ['name', 'Título del video', 'Cómo limpiar una cafetera italiana sin dañarla', 1], ['description', 'Descripción', 'Paso a paso para limpiar una cafetera italiana de aluminio o de acero, y los tres errores que la arruinan.'],
      ['thumbnail', 'URL de la miniatura', 'https://cafeterasencasa.com/img/limpiar-cafetera-video.jpg', 1], ['uploaded', 'Fecha de publicación', '2026-11-03', 1, 'date'], ['duration', 'Duración (9:12 o 1:05:30)', '9:12'],
      ['embed', 'URL para insertar el video', 'https://www.youtube.com/embed/ID_DEL_VIDEO', 1], ['content', 'URL del archivo, si está en tu servidor', ''],
    ],
  },
};
// Campos cortos: van de a dos por fila
const HALF = new Set(['brand', 'sku', 'price', 'currency', 'rating', 'reviews', 'city', 'region', 'postal', 'country', 'phone', 'author', 'publisher', 'published', 'modified', 'uploaded', 'duration']);
// "9:12" → "PT9M12S"
function isoDur(s) {
  const p = String(s).trim().split(':');
  if (!p[0] || p.length > 3 || p.some((x) => !/^\d+$/.test(x.trim()))) return '';
  const n = p.map(Number);
  const t = n.length === 3 ? n[0] * 3600 + n[1] * 60 + n[2] : n.length === 2 ? n[0] * 60 + n[1] : n[0] * 60;
  if (!t) return '';
  const H = Math.floor(t / 3600), M = Math.floor((t % 3600) / 60), S = t % 60;
  return `PT${H ? `${H}H` : ''}${M ? `${M}M` : ''}${S ? `${S}S` : ''}`;
}
const FAQ_EX = [
  ['¿Cuánto dura una vela de soja de 200 g?', 'Alrededor de 40 horas si la apagas cuando la cera derretida llega al borde del frasco.'],
  ['¿Hacen envíos a todo el país?', 'Sí. Enviamos por correo a todo el país y el envío es gratis en compras desde dos velas.'],
];

export default function schema(root, { arg }) {
  css('schema', `
  .sc-types { margin-bottom: 16px; }
  .sc-types .seg { flex-wrap: wrap; }
  .sc-g { display: grid; gap: 18px; }
  @container (min-width: 820px) { .sc-g { grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); align-items: start; } .sc-out { position: sticky; top: 84px; } }
  .sc-f { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 12px; align-content: start; }
  .sc-f > * { grid-column: 1 / -1; }
  .sc-f > .fld { margin-bottom: 10px; }
  .sc-f > .fld.half { grid-column: auto; }
  .sc-f label .req { color: var(--red-ink); }
  .sc-faq { display: grid; gap: 10px; }
  .sc-q { padding: 12px; border-radius: 10px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule); display: grid; gap: 8px; }
  .sc-q .row { justify-content: space-between; }
  .sc-q b { font-size: 14px; }
  .sc-del { min-height: 34px; padding: 0 10px; border-radius: 6px; border: 1px solid var(--rule-2); background: none; cursor: pointer; font-size: 13.5px; }
  .sc-code { position: relative; }
  .sc-code pre { margin: 0; max-height: 460px; overflow: auto; font-size: 13px; padding-top: 44px; }
  .sc-code pre, .sc-code pre code { white-space: pre-wrap; overflow-wrap: anywhere; }
  .sc-code pre .k { color: var(--slate-ink); } .sc-code pre .s { color: var(--red-ink); }
  .sc-warn { margin-top: 12px; }
  .sc-note { font-size: 14px; color: var(--ink-2); margin: 12px 0 0; }
  `);
  const saved = store.get('herr-schema', {});
  let type = TYPES[arg] ? arg : saved.type && TYPES[saved.type] ? saved.type : 'producto';
  const values = saved.values || {};
  let faq = saved.faq || FAQ_EX.map((x) => [...x]);

  root.innerHTML = `
  <div class="sc-types"><div class="seg" role="group" aria-label="Tipo de datos">${Object.entries(TYPES).map(([k, t]) => `<button type="button" data-t="${k}">${icon(t.i)}${t.n}</button>`).join('')}</div></div>
  <div class="sc-g">
    <div class="sc-f" id="sc-f"></div>
    <div class="sc-out">
      <div class="sc-code"><pre><code id="sc-c"></code></pre></div>
      <ul class="checks sc-warn" id="sc-w"></ul>
      <p class="sc-note">Pega el código en el <code>&lt;head&gt;</code> o al final del <code>&lt;body&gt;</code> de la página y compruébalo con la <a href="https://search.google.com/test/rich-results?hl=es" rel="noopener">prueba de resultados enriquecidos de Google</a>.</p>
    </div>
  </div>
  <p class="ex">Los datos que vienen cargados son un ejemplo ficticio. Cambia cada campo por los tuyos: los datos estructurados tienen que coincidir con lo que se ve en la página.</p>`;

  const formEl = $('#sc-f', root), codeEl = $('#sc-c', root);
  $('.sc-code', root).append(copyButton(() => codeEl.textContent));
  const val = (k, def) => (values[type]?.[k] ?? def);

  function form() {
    $$('[data-t]', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === type)));
    if (type === 'faq') {
      formEl.innerHTML = `<div class="sc-faq">${faq.map(([q, a], i) => `<div class="sc-q"><div class="row"><b>Pregunta ${i + 1}</b>${faq.length > 1 ? `<button type="button" class="sc-del" data-del="${i}" aria-label="Quitar la pregunta ${i + 1}">${icon('x')}Quitar</button>` : ''}</div>
        <label class="sr" for="sc-q${i}">Pregunta ${i + 1}</label><input id="sc-q${i}" data-fq="${i}" value="${esc(q)}" placeholder="Pregunta">
        <label class="sr" for="sc-a${i}">Respuesta ${i + 1}</label><textarea id="sc-a${i}" data-fa="${i}" rows="2" placeholder="Respuesta">${esc(a)}</textarea></div>`).join('')}
        <div class="row"><button type="button" class="btn btn-s" id="sc-add">${icon('plus')}Añadir pregunta</button></div></div>`;
      return;
    }
    formEl.innerHTML = TYPES[type].f.map(([k, label, def, req, opts]) => {
      const id = `sc-${type}-${k}`, v = val(k, def);
      const lab = `<label for="${id}">${esc(label)}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>`;
      const cls = `fld${HALF.has(k) ? ' half' : ''}`;
      if (Array.isArray(opts)) return `<div class="${cls}">${lab}<select id="${id}" data-k="${k}">${opts.map((o) => { const [ov, ot] = Array.isArray(o) ? o : [o, o]; return `<option value="${ov}"${ov === v ? ' selected' : ''}>${esc(ot)}</option>`; }).join('')}</select></div>`;
      return `<div class="${cls}">${lab}<input id="${id}" data-k="${k}" type="${opts === 'date' ? 'date' : 'text'}" value="${esc(v)}"${req ? ' aria-required="true"' : ''}></div>`;
    }).join('') + '<p class="ex"><span aria-hidden="true">*</span> Campo obligatorio o muy recomendado por Google.</p>';
  }

  function build() {
    const v = (k) => String(val(k, TYPES[type].f.find((f) => f[0] === k)?.[2] ?? '')).trim();
    const warn = [];
    let data;
    if (type === 'producto') {
      data = { '@context': 'https://schema.org', '@type': 'Product', name: v('name'), description: v('description') || undefined, image: v('image') || undefined, sku: v('sku') || undefined,
        brand: v('brand') ? { '@type': 'Brand', name: v('brand') } : undefined,
        offers: { '@type': 'Offer', price: v('price').replace(/[^\d.,]/g, '').replace(',', '.') || undefined, priceCurrency: v('currency'), availability: `https://schema.org/${v('availability')}` } };
      if (v('rating') && v('reviews')) data.aggregateRating = { '@type': 'AggregateRating', ratingValue: v('rating').replace(',', '.'), reviewCount: v('reviews') };
      if (!v('name')) warn.push(['no', 'Falta el nombre del producto.']);
      if (!v('price')) warn.push(['no', 'Falta el precio: sin él, Google no muestra el precio en los resultados.']);
      if (!v('image')) warn.push(['no', 'Falta la foto: es necesaria para los resultados con imagen.']);
      if (v('rating') && !v('reviews')) warn.push(['no', 'Si pones valoración, indica también cuántas reseñas hay.']);
      if (v('rating') && (Number(v('rating').replace(',', '.')) > 5 || Number(v('rating').replace(',', '.')) < 1)) warn.push(['no', 'La valoración tiene que estar entre 1 y 5.']);
      warn.push(['tip', 'Solo incluye valoraciones si las reseñas se ven en la misma página. Inventarlas va contra las reglas de Google.']);
    } else if (type === 'local') {
      data = { '@context': 'https://schema.org', '@type': v('type'), name: v('name'), image: v('image') || undefined, url: v('url') || undefined, telephone: v('phone') || undefined, priceRange: v('price') || undefined,
        address: { '@type': 'PostalAddress', streetAddress: v('street'), addressLocality: v('city'), addressRegion: v('region') || undefined, postalCode: v('postal') || undefined, addressCountry: v('country').toUpperCase() },
        openingHours: v('hours') ? v('hours').split(',').map((s) => s.trim()).filter(Boolean) : undefined };
      if (!v('street') || !v('city')) warn.push(['no', 'La dirección está incompleta.']);
      if (!v('phone')) warn.push(['tip', 'Añade el teléfono: es de lo primero que busca la gente.']);
      warn.push(['tip', 'El nombre, la dirección y el teléfono tienen que ser idénticos a los de tu ficha de Google Business Profile.']);
    } else if (type === 'articulo') {
      data = { '@context': 'https://schema.org', '@type': 'Article', headline: v('headline'), image: v('image') ? [v('image')] : undefined, datePublished: v('published') || undefined, dateModified: v('modified') || undefined,
        author: { '@type': 'Person', name: v('author'), url: v('authorUrl') || undefined }, publisher: v('publisher') ? { '@type': 'Organization', name: v('publisher') } : undefined };
      if (v('headline').length > 110) warn.push(['no', 'El título es muy largo para un artículo: acórtalo.']);
      if (!v('author')) warn.push(['no', 'Falta el autor: ayuda a mostrar quién está detrás del contenido.']);
      if (v('modified') && v('published') && v('modified') < v('published')) warn.push(['no', 'La fecha de actualización es anterior a la de publicación.']);
      warn.push(['tip', 'Actualiza «dateModified» solo cuando cambies el contenido de verdad, no para aparentar frescura.']);
    } else if (type === 'video') {
      const dur = isoDur(v('duration'));
      data = { '@context': 'https://schema.org', '@type': 'VideoObject', name: v('name'), description: v('description') || undefined, thumbnailUrl: v('thumbnail') ? [v('thumbnail')] : undefined, uploadDate: v('uploaded') || undefined, duration: dur || undefined, embedUrl: v('embed') || undefined, contentUrl: v('content') || undefined };
      if (!v('name')) warn.push(['no', 'Falta el título del video.']);
      if (!v('thumbnail')) warn.push(['no', 'Falta la miniatura: Google la necesita para mostrar el video.']);
      if (!v('uploaded')) warn.push(['no', 'Falta la fecha de publicación: es obligatoria.']);
      if (v('duration') && !dur) warn.push(['no', 'Escribe la duración como minutos y segundos (9:12) o como horas, minutos y segundos (1:05:30).']);
      if (!v('embed') && !v('content')) warn.push(['no', 'Indica la URL para insertar el video o la del archivo: así Google puede llegar a él.']);
      if (/youtube\.com\/watch|youtu\.be\//i.test(v('embed'))) warn.push(['no', 'Para insertar, usa la dirección que empieza con youtube.com/embed/, no la que usas para mirar el video.']);
      warn.push(['tip', 'Úsalo en la página de tu web donde el video es lo principal, no en todas las páginas donde aparece.']);
      warn.push(['tip', 'Si el video está en YouTube y tiene capítulos, Google puede mostrarlos como momentos clave sin que agregues nada más.']);
    } else {
      const items = faq.filter(([q, a]) => q.trim() && a.trim());
      data = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q.trim(), acceptedAnswer: { '@type': 'Answer', text: a.trim() } })) };
      if (!items.length) warn.push(['no', 'Escribe al menos una pregunta con su respuesta.']);
      warn.push(['tip', 'Google casi no muestra estas preguntas como resultado enriquecido: desde 2023, solo en algunas webs oficiales de gobierno y salud. Igual ayudan a que los buscadores entiendan la página.']);
      warn.push(['tip', 'Las preguntas y respuestas tienen que verse en la página, palabra por palabra.']);
    }
    if (!warn.some((w) => w[0] === 'no')) warn.unshift(['', 'Los campos principales están completos.']);
    const json = JSON.stringify(data, (k, x) => (x === undefined || x === '' ? undefined : x), 2);
    const code = `<script type="application/ld+json">\n${json}\n</script>`;
    codeEl.innerHTML = esc(code).replace(/(&quot;[^&]*?&quot;)(\s*:)/g, '<span class="k">$1</span>$2').replace(/(:\s*)(&quot;.*?&quot;)/g, '$1<span class="s">$2</span>');
    $('#sc-w', root).innerHTML = warn.map(([c, t]) => `<li class="${c}">${esc(t)}</li>`).join('');
    store.set('herr-schema', { type, values, faq });
  }

  root.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (k) { (values[type] ||= {})[k] = e.target.value; }
    if (e.target.dataset.fq !== undefined) faq[Number(e.target.dataset.fq)][0] = e.target.value;
    if (e.target.dataset.fa !== undefined) faq[Number(e.target.dataset.fa)][1] = e.target.value;
    build();
  });
  root.addEventListener('change', (e) => { if (e.target.tagName === 'SELECT') { (values[type] ||= {})[e.target.dataset.k] = e.target.value; build(); } });
  root.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]');
    if (t) { type = t.dataset.t; form(); build(); return; }
    if (e.target.closest('#sc-add')) { faq.push(['', '']); form(); build(); $(`#sc-q${faq.length - 1}`, root)?.focus(); return; }
    const d = e.target.closest('[data-del]');
    if (d) { faq.splice(Number(d.dataset.del), 1); form(); build(); }
  });
  form();
  build();
}
