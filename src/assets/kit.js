// Utilidades compartidas por el núcleo y las herramientas.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const icon = (n, cls = 'ico') => `<svg class="${cls}" aria-hidden="true" focusable="false"><use href="#i-${n}"/></svg>`;
export const persona = (n) => `<svg class="pers" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#p-${n}"/></svg>`;
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const debounce = (fn, ms = 120) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// Números en formato rioplatense: 1.240 y 3,5
const nf = {};
export const fmt = (n, d = 0) => (nf[d] ||= new Intl.NumberFormat('es-AR', { minimumFractionDigits: d, maximumFractionDigits: d })).format(Number.isFinite(n) ? n : 0);
export const pct = (n, d = 1) => `${fmt(n, d)} %`;
export const usd = (n) => `US$ ${fmt(n, Math.abs(n) < 10 ? 2 : 0)}`;

// Guardado local (nunca sale del navegador)
export const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* modo privado o sin espacio */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* nada */ } },
};

// Crea un elemento a partir de HTML
export function h(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// Estilos propios de cada herramienta: se insertan una sola vez
export function css(id, text) {
  if (document.querySelector(`style[data-css="${id}"]`)) return;
  const s = document.createElement('style');
  s.dataset.css = id;
  s.textContent = text;
  document.head.append(s);
}

// Globo de ayuda compartido (gráficos y herramientas)
export const tip = {
  get el() {
    let e = document.getElementById('tip');
    if (!e) { e = h('<div class="tip-box" id="tip" role="tooltip"></div>'); document.body.append(e); }
    return e;
  },
  show(html, x, y) {
    const e = this.el;
    e.innerHTML = html;
    e.classList.add('on');
    const r = e.getBoundingClientRect();
    let left = x + 14, top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    e.style.left = `${Math.max(8, left)}px`;
    e.style.top = `${Math.max(8, top)}px`;
  },
  at(html, el) { const r = el.getBoundingClientRect(); this.show(html, r.left + r.width / 2, r.top); },
  hide() { document.getElementById('tip')?.classList.remove('on'); },
};

// Observa el ancho real de un contenedor y redibuja (gráficos SVG nítidos)
export function onWidth(el, cb) {
  let last = 0;
  const ro = new ResizeObserver((entries) => {
    const w = Math.round(entries[0].contentRect.width);
    if (w > 0 && w !== last) { last = w; cb(w); }
  });
  ro.observe(el);
  return ro;
}

// Botón de copiar
export function copyButton(getText, label = 'Copiar') {
  const b = h(`<button class="copy-btn" type="button">${icon('copy')}<span>${label}</span></button>`);
  b.addEventListener('click', async () => {
    const s = b.querySelector('span');
    try { await navigator.clipboard.writeText(getText()); s.textContent = 'Copiado'; }
    catch { s.textContent = 'Selecciónalo y cópialo'; }
    setTimeout(() => { s.textContent = label; }, 1800);
  });
  return b;
}

// Interpolación con freno suave
export function tween(from, to, ms, fn) {
  if (reduced() || ms <= 0) { fn(to); return Promise.resolve(); }
  return new Promise((res) => {
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / ms);
      fn(from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });
}

// SVG
const NS = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  if (parent) parent.append(e);
  return e;
}

// Escala lineal y marcas "redondas" para ejes
export const scale = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);
export function niceTicks(max, count = 4) {
  if (max <= 0) return [0];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw);
  const out = [];
  for (let v = 0; v <= max + step * 0.001; v += step) out.push(+v.toFixed(10));
  if (out[out.length - 1] < max) out.push(out[out.length - 1] + step);
  return out;
}

// Mensaje breve para lectores de pantalla y pantalla
export function say(el, text) { el.textContent = ''; requestAnimationFrame(() => { el.textContent = text; }); }
