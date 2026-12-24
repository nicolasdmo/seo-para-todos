// SEO para todos: núcleo del sitio (módulo ES, sin dependencias)
import { $, $$, esc, norm, icon, store, tip, reduced } from './kit.js?v=32e0e528';

const ROOT = new URL('../', import.meta.url);
const body = document.body;
const TOTAL = Number(body.dataset.lessons) || 0;
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
let userScrolled = false;
['wheel', 'touchmove', 'keydown'].forEach((ev) => addEventListener(ev, () => { userScrolled = true; }, { once: true, passive: true }));

/* ---------- Avisos breves ---------- */
const toastEl = Object.assign(document.createElement('div'), { className: 'toast' });
toastEl.setAttribute('role', 'status');
body.append(toastEl);
let toastT;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => toastEl.classList.remove('on'), 3600);
}

function confetti() {
  if (reduced()) return;
  const c = Object.assign(document.createElement('canvas'), { className: 'confeti' });
  c.setAttribute('aria-hidden', 'true');
  body.append(c);
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const W = (c.width = innerWidth * dpr), H = (c.height = innerHeight * dpr);
  const ctx = c.getContext('2d');
  const cols = ['#e3120b', '#1f6fb2', '#2e6f8e', '#fbb315', '#0aac23', '#121212'];
  const ps = Array.from({ length: 170 }, (_, i) => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.25, y: H * 0.42,
    vx: (Math.random() - 0.5) * 22 * dpr, vy: (-Math.random() * 17 - 7) * dpr,
    s: (7 + Math.random() * 7) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, c: cols[i % cols.length],
  }));
  const t0 = performance.now();
  const frame = (t) => {
    ctx.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.vy += 0.42 * dpr; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
    }
    if (t - t0 < 3400) requestAnimationFrame(frame); else c.remove();
  };
  requestAnimationFrame(frame);
}

/* ---------- Menú lateral en el móvil ---------- */
const menuBtn = $('.menu-btn');
if (menuBtn) {
  const setMenu = (open) => {
    body.classList.toggle('menu-abierto', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar el índice' : 'Abrir el índice de lecciones');
    if (open) $('#menu a[aria-current]')?.scrollIntoView({ block: 'center' });
  };
  menuBtn.addEventListener('click', () => setMenu(!body.classList.contains('menu-abierto')));
  $('#menu')?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && body.classList.contains('menu-abierto')) { setMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });
}
// En escritorio, la lección actual queda a la vista dentro del índice
const sideIn = $('.side-in'), curLink = $('.side a[aria-current]');
if (sideIn && curLink && sideIn.scrollHeight > sideIn.clientHeight) sideIn.scrollTop = Math.max(0, curLink.offsetTop - sideIn.clientHeight / 2);

/* ---------- Progreso de lectura ---------- */
const DONE = 'lecciones-hechas', LAST = 'ultima-leccion';
const done = new Set(store.get(DONE, []));
const lessonOrder = $$('.lx-i[data-slug]').map((a) => ({ s: a.dataset.slug, t: a.querySelector('.lx-t')?.textContent || '', href: a.getAttribute('href') }));

function paintProgress() {
  $$('a[data-slug]').forEach((a) => a.classList.toggle('hecha', done.has(a.dataset.slug)));
  const n = [...done].length;
  $$('[data-prog-n]').forEach((e) => { e.textContent = n; });
  $$('[data-prog-meter] i').forEach((i) => { i.style.width = `${TOTAL ? Math.min(100, (n / TOTAL) * 100) : 0}%`; });
  // Portada: seguir donde se dejó
  const cta = $('#cta-start'), ph = $('#prog-home');
  if (cta && lessonOrder.length && (n > 0 || store.get(LAST, null))) {
    const last = store.get(LAST, null);
    const target = (last && !done.has(last) && lessonOrder.find((l) => l.s === last)) || lessonOrder.find((l) => !done.has(l.s));
    if (target) {
      cta.href = target.href;
      cta.querySelector('span').textContent = `Seguir con «${target.t}»`;
    } else {
      cta.href = '#lecciones';
      cta.querySelector('span').textContent = 'Repasar las lecciones';
    }
    ph?.classList.add('on');
  }
}
paintProgress();

const doneBtn = $('.done-btn');
if (doneBtn) {
  const slug = doneBtn.dataset.slug;
  store.set(LAST, slug);
  const paint = () => {
    const on = done.has(slug);
    doneBtn.setAttribute('aria-pressed', String(on));
    doneBtn.querySelector('.db-t').textContent = on ? 'Lección completada' : 'Marcar la lección como completada';
  };
  paint();
  doneBtn.addEventListener('click', () => {
    if (done.has(slug)) done.delete(slug); else done.add(slug);
    store.set(DONE, [...done]);
    paint();
    paintProgress();
    if (!done.has(slug)) return;
    if (TOTAL && done.size >= TOTAL) { confetti(); toast(`Terminaste las ${TOTAL} lecciones. Ahora toca aplicarlo: el plan de 90 días te espera.`); }
    else toast(`Lección completada. Llevas ${done.size} de ${TOTAL}.`);
  });
}

/* ---------- Índice de la página ---------- */
const tocLinks = $$('.toc a, .lab-nav a');
if (tocLinks.length) {
  const heads = tocLinks.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
  let ticking = false;
  const spy = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      let cur = heads[0];
      for (const hd of heads) { if (hd.getBoundingClientRect().top < 140) cur = hd; else break; }
      tocLinks.forEach((a) => a.classList.toggle('on', cur && a.hash === `#${cur.id}`));
    });
  };
  addEventListener('scroll', spy, { passive: true });
  spy();
}

/* ---------- Bloques de código con botón de copiar ---------- */
$$('.art pre').forEach((pre) => {
  if (pre.closest('[data-tool]')) return;
  const wrap = document.createElement('div');
  wrap.className = 'code';
  pre.replaceWith(wrap);
  wrap.append(pre);
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'copy-btn';
  b.innerHTML = `${icon('copy')}<span>Copiar</span>`;
  b.addEventListener('click', async () => {
    const s = b.querySelector('span');
    try { await navigator.clipboard.writeText(pre.innerText.trim()); s.textContent = 'Copiado'; } catch { s.textContent = 'Selecciónalo y cópialo'; }
    setTimeout(() => { s.textContent = 'Copiar'; }, 1800);
  });
  wrap.append(b);
});

/* ---------- Tablas apilables en pantallas pequeñas ---------- */
$$('.art table').forEach((t) => {
  const heads = $$('thead th', t).map((th) => th.textContent.trim());
  if (heads.length < 2) return;
  t.classList.add('stack');
  $$('tbody tr', t).forEach((tr) => [...tr.children].forEach((td, i) => td.setAttribute('data-l', heads[i] || '')));
});

/* ---------- Globos de ayuda en gráficos simples ---------- */
document.addEventListener('pointerover', (e) => { const el = e.target.closest?.('[data-tip]'); if (el) tip.show(el.dataset.tip, e.clientX, e.clientY); });
document.addEventListener('pointermove', (e) => { const el = e.target.closest?.('[data-tip]'); if (el) tip.show(el.dataset.tip, e.clientX, e.clientY); });
document.addEventListener('pointerout', (e) => { if (e.target.closest?.('[data-tip]')) tip.hide(); });
document.addEventListener('focusin', (e) => { const el = e.target.closest?.('[data-tip]'); if (el) tip.at(el.dataset.tip, el); });
document.addEventListener('focusout', (e) => { if (e.target.closest?.('[data-tip]')) tip.hide(); });

/* ---------- Listas de tareas con progreso (checklist y plan) ---------- */
$$('[data-checklist]').forEach((box) => {
  const key = box.dataset.checklist;
  const cajas = $$('input[type="checkbox"]', box);
  const state = store.get(key, {});
  const txt = $('[data-cl-txt]', box), bar = $('[data-cl-meter] i', box);
  const paint = () => {
    const n = cajas.filter((c) => c.checked).length;
    const done = box.dataset.done || 'listas';
    if (txt) txt.textContent = `${n} de ${cajas.length} ${box.dataset.unit || 'tareas'} ${n === 1 ? done.replace(/s$/, '') : done}`;
    if (bar) bar.style.width = `${(n / cajas.length) * 100}%`;
  };
  cajas.forEach((c) => {
    c.checked = Boolean(state[c.id]);
    c.addEventListener('change', () => {
      if (c.checked) state[c.id] = true; else delete state[c.id];
      store.set(key, state);
      paint();
      if (c.checked && cajas.every((x) => x.checked)) toast('Todo listo. Buen trabajo.');
    });
  });
  $('[data-cl-reset]', box)?.addEventListener('click', () => {
    if (!confirm('¿Desmarcar todas las tareas de esta lista?')) return;
    cajas.forEach((c) => { c.checked = false; delete state[c.id]; });
    store.set(key, state);
    paint();
  });
  $('[data-cl-print]', box)?.addEventListener('click', () => print());
  paint();
});

/* ---------- Pestañas (plan de 90 días) ---------- */
$$('[data-tabs]').forEach((wrap) => {
  const key = `pestana-${wrap.dataset.tabs}`;
  const tabs = $$('[role="tab"]', wrap);
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    store.set(key, tab.id);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); select(tabs[(i + d + tabs.length) % tabs.length], true); }
    });
  });
  const pedida = tabs.find((t) => location.hash === `#${t.getAttribute('aria-controls')}`);
  const saved = document.getElementById(store.get(key, ''));
  select(pedida || (tabs.includes(saved) ? saved : tabs[0]));
});

/* ---------- Glosario: buscador e índice alfabético ---------- */
const gq = $('#buscar-glosario');
if (gq) {
  const dts = $$('.glosario dt');
  const none = $('.sin-resultados');
  const count = $('#glos-n');
  const az = $('#glos-az');
  if (az) {
    const seen = new Map();
    dts.forEach((dt) => {
      const ch = norm(dt.textContent.trim()[0] || '');
      const L = /[a-z]/.test(ch) ? ch.toUpperCase() : '#';
      if (!seen.has(L)) seen.set(L, dt.id);
    });
    az.innerHTML = [...seen].map(([L, id]) => `<a href="#${id}">${L}</a>`).join('');
  }
  const run = () => {
    const q = norm(gq.value.trim());
    let shown = 0;
    dts.forEach((dt) => {
      const dd = dt.nextElementSibling;
      const hit = !q || norm(`${dt.textContent} ${dd.textContent}`).includes(q);
      dt.hidden = !hit; dd.hidden = !hit;
      if (hit) shown++;
    });
    none.style.display = shown ? 'none' : 'block';
    if (count) count.textContent = q ? `${shown} ${shown === 1 ? 'término' : 'términos'}` : `${dts.length} términos`;
    if (az) az.hidden = Boolean(q);
  };
  gq.addEventListener('input', run);
  run();
}

/* ---------- Buscador de la guía (Ctrl K) ---------- */
const pal = $('#pal'), palQ = $('#pal-q'), palRes = $('#pal-res');
let idx = null, shown = [], sel = 0, opener = null;
const KIND = { Lección: 'book', Herramienta: 'flask', Glosario: 'tag', Página: 'doc', Sección: 'hash', Seguir: 'replay' };
const PLURAL = { Lección: 'Lecciones', Herramienta: 'Herramientas', Glosario: 'Glosario', Página: 'Páginas', Sección: 'Secciones', Seguir: 'Seguir leyendo' };

async function loadIndex() {
  if (idx) return idx;
  try {
    const r = await fetch(new URL('search.json?v=32e0e528', ROOT));
    idx = await r.json();
    idx.forEach((it) => { it.nt = norm(it.t); it.ns = norm(it.s); it.nd = norm(it.d); });
  } catch { idx = []; }
  return idx;
}

// Posición de t al principio de una palabra («red» está en «redes», no en «featured»), o -1
function at(hay, t, from = 0) {
  let i = hay.indexOf(t, from);
  while (i > 0 && /[a-z0-9]/.test(hay[i - 1])) i = hay.indexOf(t, i + 1);
  return i;
}

function mark(text, toks) {
  if (!toks.length) return esc(text);
  const n = norm(text);
  const hit = new Array(text.length).fill(false);
  for (const t of toks) { let i = at(n, t); while (i >= 0) { for (let k = i; k < i + t.length; k++) hit[k] = true; i = at(n, t, i + t.length); } }
  let out = '', open = false;
  for (let i = 0; i < text.length; i++) {
    if (hit[i] && !open) { out += '<mark>'; open = true; }
    if (!hit[i] && open) { out += '</mark>'; open = false; }
    out += esc(text[i]);
  }
  return out + (open ? '</mark>' : '');
}

// Palabras que no ayudan a buscar y plurales simples: «fichas de google» encuentra «ficha de Google»
const STOP = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'en', 'y', 'e', 'a', 'o', 'u', 'un', 'una', 'unos', 'unas', 'para', 'por', 'con', 'que', 'como', 'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'al', 'lo', 'se', 'es']);
const stem = (t) => (t.length > 4 && /[lrndj]es$/.test(t) ? t.slice(0, -2) : t.length > 3 && t.endsWith('s') ? t.slice(0, -1) : t);

function search(q) {
  const nq = norm(q.trim());
  const words = nq.split(/[\s,.;:¿?¡!]+/).filter(Boolean);
  const useful = words.filter((w) => !STOP.has(w));
  const toks = [...new Set((useful.length ? useful : words).map(stem))];
  let res;
  if (!toks.length) {
    res = [];
    const last = store.get(LAST, null);
    const lastItem = last && idx.find((it) => it.k === 'Lección' && it.u === `${last}/`);
    if (lastItem && !done.has(last)) res.push({ ...lastItem, k: 'Seguir' });
    res.push(...idx.filter((it) => it.k === 'Lección'), ...idx.filter((it) => it.k === 'Herramienta'), ...idx.filter((it) => it.k === 'Página'));
  } else {
    // Primero, lo que contiene todas las palabras; si no hay nada, lo que contiene al menos la mitad
    const rank = (need) => {
      const scored = [];
      for (const it of idx) {
        let sc = 0, hits = 0;
        for (const t of toks) {
          const a = at(it.nt, t), b = at(it.ns, t), c = at(it.nd, t);
          if (a < 0 && b < 0 && c < 0) continue;
          hits++;
          sc += a === 0 ? 16 : a > 0 ? 11 : b >= 0 ? 3 : 2;
          // Palabra completa (o su plural): «red» puntúa más en «red social» que en «redacción»
          if (a >= 0 && /^(es|s)?([^a-z0-9]|$)/.test(it.nt.slice(a + t.length))) sc += 6;
        }
        if (hits < need) continue;
        if (it.nt.startsWith(nq)) sc += 30; else if (it.nt.includes(nq)) sc += 12;
        scored.push({ it, sc: sc * it.w * (hits / toks.length) });
      }
      return scored;
    };
    let scored = rank(toks.length);
    if (!scored.length && toks.length > 1) scored = rank(Math.ceil(toks.length / 2));
    scored.sort((x, y) => y.sc - x.sc);
    res = scored.slice(0, 40).map((s) => s.it);
  }
  // Agrupar respetando el orden del mejor resultado de cada grupo
  const groups = new Map();
  res.forEach((it) => { if (!groups.has(it.k)) groups.set(it.k, []); groups.get(it.k).push(it); });
  shown = [...groups.values()].flat();
  sel = 0;
  if (!shown.length) {
    palRes.innerHTML = `<p class="pal-empty">No encontramos «${esc(q)}». Prueba con otra palabra, por ejemplo «enlaces» o «velocidad».</p>`;
    palQ.removeAttribute('aria-activedescendant');
    return;
  }
  let i = 0;
  palRes.innerHTML = [...groups].map(([k, list]) => `<p class="pal-g">${PLURAL[k] || k}</p>${list.map((it) => `
    <a class="pal-o" role="option" id="po-${i}" data-i="${i++}" href="${new URL(it.u, ROOT).href}" aria-selected="false">${icon(KIND[it.k] || 'doc')}<span class="pal-tx"><b>${mark(it.t, toks)}</b><span>${mark(it.s, toks)}</span></span></a>`).join('')}`).join('');
  paintSel();
}

function paintSel() {
  $$('.pal-o', palRes).forEach((o) => o.setAttribute('aria-selected', String(Number(o.dataset.i) === sel)));
  const cur = $(`#po-${sel}`);
  if (cur) { palQ.setAttribute('aria-activedescendant', cur.id); cur.scrollIntoView({ block: 'nearest' }); }
}

function openPal() {
  if (!pal) return;
  opener = document.activeElement;
  pal.hidden = false;
  body.classList.add('pal-on');
  palQ.value = '';
  palQ.focus();
  palRes.innerHTML = '<p class="pal-empty">Cargando el índice…</p>';
  loadIndex().then(() => search(palQ.value));
}
function closePal() {
  if (!pal || pal.hidden) return;
  pal.hidden = true;
  body.classList.remove('pal-on');
  opener?.focus?.();
}

if (pal) {
  if (isMac) $$('.search-btn kbd').forEach((k) => { k.textContent = '⌘ K'; });
  $$('.search-btn').forEach((b) => b.addEventListener('click', openPal));
  pal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closePal(); });
  palQ.addEventListener('input', () => idx && search(palQ.value));
  palRes.addEventListener('pointermove', (e) => { const o = e.target.closest('.pal-o'); if (o && Number(o.dataset.i) !== sel) { sel = Number(o.dataset.i); paintSel(); } });
  palRes.addEventListener('click', (e) => { if (e.target.closest('.pal-o')) closePal(); });
  pal.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!shown.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
      paintSel();
    } else if (e.key === 'Enter') {
      const cur = $(`#po-${sel}`);
      if (cur) { e.preventDefault(); closePal(); location.href = cur.href; }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      palQ.focus();
    }
  });
}
addEventListener('keydown', (e) => {
  if ((e.key === 'k' || e.key === 'K') && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    if (pal?.hidden) openPal(); else closePal();
  } else if (e.key === '/' && pal?.hidden && !e.target.closest('input, textarea, select, [contenteditable="true"]')) {
    e.preventDefault();
    openPal();
  } else if (e.key === 'Escape' && pal && !pal.hidden) {
    e.preventDefault();
    closePal();
  }
});

/* ---------- Herramientas interactivas ---------- */
const toolEls = $$('[data-tool]');
if (toolEls.length) {
  Promise.allSettled(toolEls.map(async (el) => {
    try {
      const mod = await import(`./tools/${el.dataset.tool}.js?v=32e0e528`);
      el.replaceChildren();
      await mod.default(el, { arg: el.dataset.arg || '', toast });
      el.classList.add('listo');
    } catch (err) {
      console.error(err);
      el.innerHTML = '<p class="tb-load">No se pudo cargar esta herramienta. Recarga la página para intentarlo de nuevo.</p>';
    }
  })).then(() => {
    // Las herramientas cambian de alto al cargarse: volver al ancla pedida
    if (location.hash && !userScrolled) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  });
}

/* ---------- Portada ---------- */
const hero = $('#hero-sim');
if (hero) import('./hero.js?v=32e0e528').then((m) => m.default(hero)).catch((err) => console.error(err));

/* ---------- Gráficos que se dibujan al aparecer ---------- */
const reveals = $$('[data-reveal]');
if (reveals.length && !reduced() && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  reveals.forEach((el) => {
    // Solo se esconde lo que todavía no está a la vista: nada parpadea al cargar
    if (el.getBoundingClientRect().top > innerHeight * 0.9) { el.classList.add('pre'); io.observe(el); }
  });
}
