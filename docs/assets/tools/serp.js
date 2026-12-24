// Simulador de resultados: mide el título y la descripción en píxeles, como Google.
import { $, $$, esc, norm, icon, store, css, fmt } from '../kit.js?v=32e0e528';

const PRESETS = {
  sofia: { label: 'Sofía · tienda', site: 'Velas del Sur', title: 'Velas de soja aromáticas artesanales | Velas del Sur', url: 'velasdelsur.com/velas-de-soja', desc: 'Velas de soja hechas a mano en 24 aromas, con mecha de algodón y 40 horas de duración. Envío a todo el país. Elige la tuya.', kw: 'velas de soja' },
  martin: { label: 'Martín · afiliados', site: 'Cafeteras en Casa', title: 'Las 7 mejores cafeteras italianas, probadas en casa', url: 'cafeterasencasa.com/mejores-cafeteras-italianas', desc: 'Probamos 15 cafeteras italianas durante dos meses. Descubre cuál conviene según cuántas tazas tomas, tu cocina y tu presupuesto.', kw: 'mejores cafeteras italianas' },
  ana: { label: 'Ana · para mejorar', site: 'Veterinaria Patitas', title: 'VETERINARIA PATITAS ➤➤ LA MEJOR VETERINARIA DE ROSARIO Y ALREDEDORES ★★★', url: 'patitasvet.com.ar/index.php?page_id=12', desc: 'Bienvenidos a nuestra web.', kw: 'veterinaria en rosario' },
};
const CTA = /\b(descubr|elig|compr|pid|ped|reserv|consult|mir|aprend|encontr|conoc|prob|compar|llam|escrib|visit|empez|calcul|sac|agend|suscrib|descarg|lee|leé|comenz|aprovech)/;
const LIMIT_T = 580;
const LIMIT_D = { desktop: 920, mobile: 680 };

const ctx = document.createElement('canvas').getContext('2d');
const px = (text, font) => { ctx.font = font; return ctx.measureText(text).width; };
function cut(text, font, limit) {
  if (px(text, font) <= limit) return { text, cut: false };
  let lo = 0, hi = text.length;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (px(`${text.slice(0, mid)} ...`, font) <= limit) lo = mid; else hi = mid - 1; }
  let at = text.lastIndexOf(' ', lo);
  if (at < lo * 0.7) at = lo;
  return { text: `${text.slice(0, at).replace(/[\s,.;:|·–-]+$/, '')} ...`, cut: true };
}
function bold(text, kw) {
  const k = norm(kw.trim());
  if (k.length < 3) return esc(text);
  const n = norm(text);
  let out = '', i = 0, j;
  while ((j = n.indexOf(k, i)) >= 0) { out += `${esc(text.slice(i, j))}<b>${esc(text.slice(j, j + k.length))}</b>`; i = j + k.length; }
  return out + esc(text.slice(i));
}
const crumbs = (u) => {
  const clean = u.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
  const [host, ...rest] = clean.split('/');
  return { host: host || 'tuweb.com', path: rest.filter(Boolean) };
};

export default function serp(root) {
  css('serp', `
  .sp-pre { margin-bottom: 18px; }
  .sp-l { font-size: 14px; color: var(--muted); margin-right: 4px; }
  .sp-g { display: grid; gap: 20px; }
  @container (min-width: 820px) { .sp-g { grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); align-items: start; } .sp-side { position: sticky; top: 84px; } }
  .sp-opts { margin-bottom: 12px; gap: 6px 14px; }
  .sp-prev { background: var(--serp-bg); border-radius: 12px; box-shadow: inset 0 0 0 1px var(--rule); padding: 16px 18px; font-family: Arial, Helvetica, sans-serif; max-width: 640px; transition: max-width .25s; }
  .sp-prev.mobile { max-width: 390px; }
  .sp-prev .serp-title { margin: 8px 0 4px; overflow-wrap: anywhere; }
  .sp-prev.mobile .serp-title { font-size: 18px; }
  .sp-prev .serp-desc b { color: var(--serp-u); }
  .sp-prev .serp-site small { overflow-wrap: anywhere; }
  .sp-date { color: var(--serp-d); }
  .sp-stars { display: flex; align-items: center; gap: 6px; font-size: 13.5px; color: var(--serp-d); margin-top: 6px; }
  .sp-stars .ico { width: 14px; height: 14px; fill: #e7a600; stroke: #e7a600; }
  .sp-score { margin-top: 18px; }
  .sp-score p { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 10px; margin: 0 0 6px; }
  .sp-score strong { font-size: 26px; line-height: 1; }
  .sp-score span { font-size: 15px; color: var(--ink-2); }
  `);

  const saved = store.get('herr-serp', null);
  const st = { dev: 'desktop', stars: false, date: false, ...PRESETS.sofia, ...(saved || {}) };

  root.innerHTML = `
  <div class="row sp-pre" role="group" aria-label="Cargar un ejemplo"><span class="sp-l">Ejemplos:</span>${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="chip" data-p="${k}">${esc(p.label)}</button>`).join('')}<button type="button" class="chip" data-p="">${icon('x')}Vaciar</button></div>
  <div class="sp-g">
    <div class="sp-form">
      <div class="fld"><label for="sp-t">Título de la página (etiqueta <code>title</code>)</label><input id="sp-t" maxlength="140" autocomplete="off"><div class="meter" id="sp-tm"><i></i></div><p class="mt"><span id="sp-tc"></span><span id="sp-tp"></span></p></div>
      <div class="fld"><label for="sp-d">Meta descripción</label><textarea id="sp-d" rows="4" maxlength="320"></textarea><div class="meter" id="sp-dm"><i></i></div><p class="mt"><span id="sp-dc"></span><span id="sp-dp"></span></p></div>
      <div class="grid2">
        <div class="fld"><label for="sp-u">Dirección (URL)</label><input id="sp-u" inputmode="url" spellcheck="false" autocomplete="off"></div>
        <div class="fld"><label for="sp-k">Palabra clave principal</label><input id="sp-k" autocomplete="off"></div>
      </div>
    </div>
    <div class="sp-side">
      <div class="row sp-opts">
        <div class="seg" role="group" aria-label="Dispositivo"><button type="button" data-dev="desktop">${icon('monitor')}Escritorio</button><button type="button" data-dev="mobile">${icon('phone')}Móvil</button></div>
        <label class="chk"><input type="checkbox" id="sp-s">Estrellas</label>
        <label class="chk"><input type="checkbox" id="sp-f">Fecha</label>
      </div>
      <div class="sp-prev" id="sp-prev"></div>
      <div class="sp-score"><p><strong id="sp-n"></strong><span id="sp-lbl"></span></p><div class="meter" id="sp-m"><i></i></div></div>
      <ul class="checks" id="sp-ch"></ul>
    </div>
  </div>
  <p class="ex">Los ejemplos son ficticios. Las medidas en píxeles son aproximadas: Google usa una letra parecida a Arial de 20 px en los títulos y suele cortarlos cerca de los 580 px.</p>`;

  const I = { t: $('#sp-t', root), d: $('#sp-d', root), u: $('#sp-u', root), k: $('#sp-k', root), s: $('#sp-s', root), f: $('#sp-f', root) };
  const fill = () => { I.t.value = st.title; I.d.value = st.desc; I.u.value = st.url; I.k.value = st.kw; I.s.checked = st.stars; I.f.checked = st.date; };
  fill();

  function meter(el, used, limit) {
    const k = used / limit;
    el.classList.toggle('bad', k > 1);
    el.classList.toggle('warn', k > 0.92 && k <= 1);
    el.querySelector('i').style.width = `${Math.min(100, k * 100)}%`;
  }

  function render() {
    Object.assign(st, { title: I.t.value, desc: I.d.value, url: I.u.value, kw: I.k.value, stars: I.s.checked, date: I.f.checked });
    store.set('herr-serp', st);
    const mobile = st.dev === 'mobile';
    const title = st.title.trim(), desc = st.desc.trim(), kw = st.kw.trim();
    const tw = px(title, '20px Arial'), dw = px(desc, '14px Arial'), dl = LIMIT_D[st.dev];
    const T = cut(title || 'Escribe un título', '20px Arial', LIMIT_T);
    const D = cut(desc || 'Si no escribes una descripción, Google elige un trozo de texto de tu página.', '14px Arial', dl);
    const { host, path } = crumbs(st.url);
    const preset = Object.values(PRESETS).find((p) => crumbs(p.url).host === host);
    const site = preset ? preset.site : host.replace(/^www\./, '');

    $$('.seg button', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dev === st.dev)));
    $('#sp-tc', root).textContent = `${title.length} caracteres`;
    $('#sp-tp', root).textContent = `${fmt(tw)} de ${LIMIT_T} px`;
    meter($('#sp-tm', root), tw, LIMIT_T);
    $('#sp-dc', root).textContent = `${desc.length} caracteres`;
    $('#sp-dp', root).textContent = `${fmt(dw)} de ${dl} px (${mobile ? 'móvil' : 'escritorio'})`;
    meter($('#sp-dm', root), dw, dl);

    const prev = $('#sp-prev', root);
    prev.classList.toggle('mobile', mobile);
    prev.innerHTML = `
      <div class="serp-site"><span class="fav">${esc(site[0]?.toUpperCase() || 'W')}</span><span>${esc(site)}<small>https://${esc(host)}${path.map((p) => ` › ${esc(p)}`).join('')}</small></span></div>
      <span class="serp-title">${esc(T.text)}</span>
      <p class="serp-desc">${st.date ? '<span class="sp-date">12 dic 2026 · </span>' : ''}${bold(D.text, kw)}</p>
      ${st.stars ? `<p class="sp-stars"><span aria-hidden="true">${icon('star').repeat(4)}</span>Valoración: 4,6 · 128 reseñas</p>` : ''}`;

    // Revisión
    const nt = norm(title), nd = norm(desc), nk = norm(kw);
    const words = title.split(/\s+/).filter((w) => w.length > 3);
    const caps = words.filter((w) => w === w.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(w)).length;
    const symbols = (title.match(/[➤►▶✓✔★☆✅🔥⭐|!]/gu) || []).length;
    const shouty = caps >= 3 || symbols >= 3 || /([➤►★!])\1/u.test(title);
    const hasKw = nk.length >= 3;
    const kwT = hasKw && nt.includes(nk);
    const kwEarly = kwT && nt.indexOf(nk) <= Math.max(12, nt.length * 0.4);
    const kwD = hasKw && nd.includes(nk);
    const urlBad = /[?=&_]|%20/.test(st.url) || path.length > 4 || st.url.length > 90 || /[A-Z]/.test(path.join(''));
    const overlap = (() => {
      const a = new Set(nt.split(/\W+/).filter((w) => w.length > 3)), b = nd.split(/\W+/).filter((w) => w.length > 3);
      return b.length ? b.filter((w) => a.has(w)).length / b.length : 0;
    })();
    const C = [
      title.length >= 25 && tw <= LIMIT_T
        ? [1, 'El título cabe entero sin cortarse.']
        : tw > LIMIT_T ? [0, `El título se corta: sobran unos ${fmt(tw - LIMIT_T)} px (alrededor de ${Math.ceil((tw - LIMIT_T) / 9.5)} letras).`]
          : [0, 'El título es muy corto: aprovecha el espacio para decir qué ofrece la página.'],
      hasKw ? (kwT ? [1, 'La palabra clave aparece en el título.'] : [0, 'La palabra clave no aparece en el título.']) : [2, 'Escribe la palabra clave para revisar si aparece.'],
      hasKw ? (kwEarly ? [1, 'La palabra clave está al principio, donde más se lee.'] : [0, 'Acerca la palabra clave al comienzo del título.']) : [2, 'Lo ideal es que la palabra clave vaya al principio.'],
      shouty ? [0, 'Evita las mayúsculas sostenidas y los símbolos de adorno (➤ ★): restan confianza y Google puede reescribir el título.'] : [1, 'Sin mayúsculas sostenidas ni símbolos de adorno.'],
      desc.length >= 70 && !D.cut ? [1, 'La descripción tiene buen largo y no se corta.']
        : D.cut ? [0, `La descripción se corta en ${mobile ? 'el móvil' : 'el escritorio'}: deja lo importante al principio o acórtala.`]
          : [0, 'La descripción es muy corta: explica qué va a encontrar la persona y por qué le conviene hacer clic.'],
      hasKw ? (kwD ? [1, 'La palabra clave está en la descripción: Google la resalta en negrita.'] : [0, 'Incluye la palabra clave en la descripción: Google la resalta en negrita.']) : [2, 'Google resalta en negrita las palabras buscadas.'],
      CTA.test(nd) ? [1, 'La descripción invita a actuar.'] : [0, 'Cierra la descripción con una invitación: «Elige», «Descubre», «Pide tu turno»…'],
      urlBad ? [0, 'La URL tiene parámetros, guiones bajos o es muy larga. Mejor algo corto como /velas-de-soja/.'] : [1, 'La URL es corta y legible.'],
      desc && overlap < 0.6 ? [1, 'El título y la descripción se complementan en vez de repetirse.'] : [0, 'La descripción repite el título: úsala para sumar información.'],
    ];
    const ok = C.filter((c) => c[0] === 1).length;
    $('#sp-n', root).textContent = `${ok} de ${C.length}`;
    $('#sp-lbl', root).textContent = ok >= 8 ? 'Muy bien: este resultado invita a hacer clic.' : ok >= 5 ? 'Va bien, pero hay detalles para mejorar.' : 'Hay bastante para mejorar.';
    const m = $('#sp-m', root);
    m.classList.toggle('bad', ok < 5);
    m.classList.toggle('warn', ok >= 5 && ok < 8);
    m.querySelector('i').style.width = `${(ok / C.length) * 100}%`;
    $('#sp-ch', root).innerHTML = C.map(([s, t]) => `<li class="${s === 1 ? '' : s === 0 ? 'no' : 'tip'}">${esc(t)}</li>`).join('');
  }

  root.addEventListener('input', render);
  $$('.seg button', root).forEach((b) => b.addEventListener('click', () => { st.dev = b.dataset.dev; render(); }));
  $$('[data-p]', root).forEach((b) => b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.p];
    Object.assign(st, p ? { title: p.title, desc: p.desc, url: p.url, kw: p.kw } : { title: '', desc: '', url: '', kw: '' });
    fill();
    render();
    if (!p) I.t.focus();
  }));
  render();
}
