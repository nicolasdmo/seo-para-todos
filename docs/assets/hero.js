// Portada: simulación de un buscador donde "tu web" sube del puesto 6 al 1.
// Datos inventados. Con "reducir movimiento" se muestra directamente el estado final.
import { $, $$, esc, fmt, reduced } from './kit.js?v=7dcb6a00';

const CASES = [
  {
    q: 'veterinaria en rosario abierta domingo',
    me: { n: 'Veterinaria Patitas', p: '› guardia-domingos', t: 'Veterinaria Patitas · Guardia los domingos en Rosario', d: 'Abierto domingos y feriados de 9 a 21 h. Pide turno por WhatsApp en un minuto.' },
    others: [
      { n: 'Guía Mascotas', p: '› rosario › abiertas-hoy', t: 'Veterinarias abiertas hoy en Rosario: lista completa', d: 'Direcciones, teléfonos y horarios de clínicas de toda la ciudad.' },
      { n: 'Clínica del Parque', p: '› contacto', t: 'Clínica del Parque · Atención de lunes a sábado', d: 'Consultas, vacunas y cirugías. Sacá turno online.' },
      { n: 'Foro Animal', p: '› preguntas › urgencias', t: '¿Alguna veterinaria abierta el domingo en Rosario?', d: 'Respuestas de vecinos con recomendaciones de guardias.' },
      { n: 'Diario de la Ciudad', p: '› servicios', t: 'Farmacias y veterinarias de turno este fin de semana', d: 'Actualizado cada viernes con los turnos de guardia.' },
      { n: 'Mundo Mascota', p: '› blog', t: 'Qué hacer si tu mascota se enferma un domingo', d: 'Síntomas de alarma y cuándo conviene ir a una guardia.' },
    ],
    clicks: [38, 96, 210, 410], pos: [6.4, 4.1, 2.3, 1.2],
  },
  {
    q: 'mejor cafetera italiana para 2 personas',
    me: { n: 'Cafeteras en Casa', p: '› mejores-cafeteras-italianas', t: 'Las 7 mejores cafeteras italianas: probamos 15 en casa', d: 'Comparativa con fotos propias, tiempos y cuál conviene para dos tazas.' },
    others: [
      { n: 'Revista Hogar', p: '› cocina › cafeteras', t: 'Cafeteras italianas: guía de compra', d: 'Materiales, tamaños y consejos para elegir la tuya.' },
      { n: 'Cocina Total', p: '› cafetera-italiana-3-tazas', t: 'Cafetera italiana 3 tazas de aluminio · Envío gratis', d: 'Precio especial por tiempo limitado. Cuotas sin interés.' },
      { n: 'Foro Café', p: '› hilos › primera-cafetera', t: '¿Qué cafetera italiana me compro para empezar?', d: 'Experiencias de usuarios con distintas marcas y modelos.' },
      { n: 'Blog del Barista', p: '› moka-vs-prensa', t: 'Moka o prensa francesa: cuál elegir', d: 'Diferencias de sabor, precio y facilidad de uso.' },
      { n: 'Comparador Ya', p: '› cafeteras', t: 'Cafeteras italianas: compara precios en 30 tiendas', d: 'Encuentra el precio más bajo antes de comprar.' },
    ],
    clicks: [120, 340, 780, 1620], pos: [6.8, 4.3, 2.2, 1.4],
  },
  {
    q: 'velas de soja aromáticas artesanales',
    me: { n: 'Velas del Sur', p: '› velas-de-soja', t: 'Velas de soja aromáticas artesanales · Envío a todo el país', d: '24 aromas, mecha de algodón y 40 horas de duración. Hechas a mano.' },
    others: [
      { n: 'Bazar Online', p: '› deco › velas', t: 'Velas aromáticas: más de 300 modelos', d: 'Elegí entre cientos de opciones para regalar o decorar.' },
      { n: 'Hacelo Vos', p: '› tutoriales › velas', t: 'Cómo hacer velas de soja en casa paso a paso', d: 'Materiales, temperaturas y errores comunes.' },
      { n: 'Deco Ideas', p: '› aromas', t: 'Los aromas que más relajan, según expertos', d: 'Lavanda, vainilla y otros clásicos para cada ambiente.' },
      { n: 'Mercado Artesano', p: '› velas', t: 'Velas artesanales de emprendedores locales', d: 'Productos hechos a mano por pequeñas marcas.' },
      { n: 'Tienda Natural', p: '› hogar', t: 'Velas naturales sin parafina · Ofertas', d: 'Cera de soja y de abeja. Hasta 20 % de descuento.' },
    ],
    clicks: [64, 190, 420, 880], pos: [6.1, 3.9, 2.1, 1.3],
  },
];
const STEPS = [[1, 3], [2, 1], [3, 0]]; // [paso de métricas, puesto de destino (0 = primero)]
const STOP = Symbol('stop');

export default function hero(win) {
  const wrap = win.closest('.hero-art');
  const qEl = $('#hs-q', win), list = $('#hs-r', win), caret = $('.caret', win);
  const clicksEl = $('#hs-clicks', wrap), posEl = $('#hs-pos', wrap), spark = $('#hs-spark', wrap);
  const chips = $$('[data-case]', wrap), replay = $('.hs-re', wrap), live = $('#hs-live', wrap);
  const still = reduced();
  let run = 0, visible = true, ci = 0, els = [], order = [], metric = { c: 0, p: 0 };

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(wrap);

  // Espera que se detiene si la portada no está a la vista o la pestaña está oculta
  const wait = (ms, id) => new Promise((resolve, reject) => {
    let left = ms, last = performance.now();
    const tick = (now) => {
      if (id !== run) return reject(STOP);
      if (visible && !document.hidden) left -= now - last;
      last = now;
      if (left <= 0) resolve(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

  const series = (c) => {
    // 12 semanas: tres por cada puesto, con algo de ruido fijo
    const noise = [0.92, 1.06, 0.97, 1.04, 0.95, 1.03, 0.98, 1.05, 0.96, 1.02, 0.99, 1.04];
    return noise.map((k, i) => c.clicks[Math.floor(i / 3)] * k);
  };
  function drawSpark(c, upto) {
    const s = series(c), max = Math.max(...s) * 1.08;
    const pts = s.slice(0, upto).map((v, i) => [(i / 11) * 220, 38 - (v / max) * 34]);
    if (!pts.length) { spark.querySelectorAll('path').forEach((p) => p.setAttribute('d', '')); return; }
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    spark.querySelector('.sl').setAttribute('d', line);
    spark.querySelector('.sa').setAttribute('d', `${line} L${pts[pts.length - 1][0].toFixed(1)} 40 L0 40 Z`);
  }
  function setMetrics(c, k, animate) {
    const to = { c: c.clicks[k], p: c.pos[k] };
    const from = { ...metric };
    metric = to;
    if (!animate || still) { clicksEl.textContent = fmt(to.c); posEl.textContent = fmt(to.p, 1); return; }
    const t0 = performance.now();
    const step = (now) => {
      const e = 1 - (1 - Math.min(1, (now - t0) / 800)) ** 3;
      clicksEl.textContent = fmt(from.c + (to.c - from.c) * e);
      posEl.textContent = fmt(from.p + (to.p - from.p) * e, 1);
      if (e < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function build(c) {
    list.replaceChildren();
    const items = [...c.others.map((o) => ({ ...o, me: false })), { ...c.me, me: true }];
    els = items.map((it) => {
      const li = document.createElement('li');
      li.className = `r hide${it.me ? ' me' : ''}`;
      li.innerHTML = `<span class="r-s"><span class="r-f">${esc(it.n[0])}</span><span class="r-n">${esc(it.n)}</span><span class="r-p">${esc(it.p)}</span></span><span class="r-t">${esc(it.t)}</span><span class="r-d">${esc(it.d)}</span>${it.me ? '<span class="me-tag">Tu web</span>' : ''}`;
      list.append(li);
      return li;
    });
    order = els.slice();
    place();
  }
  const place = () => order.forEach((el, i) => { el.style.setProperty('--i', i); el.setAttribute('aria-posinset', i + 1); });
  function moveMe(to) {
    const me = els[els.length - 1];
    order.splice(order.indexOf(me), 1);
    order.splice(to, 0, me);
    place();
  }
  function setChips() { chips.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.case) === ci))); }

  function showFinal() {
    const c = CASES[ci];
    setChips();
    build(c);
    els.forEach((el) => el.classList.remove('hide'));
    moveMe(0);
    qEl.textContent = c.q;
    setMetrics(c, 3, false);
    drawSpark(c, 12);
    live.textContent = `Caso de ${['Ana', 'Martín', 'Sofía'][ci]}: su web pasa del puesto 6 al 1 para «${c.q}».`;
  }

  async function play(id) {
    const c = CASES[ci];
    setChips();
    build(c);
    qEl.textContent = '';
    clicksEl.textContent = '0';
    posEl.textContent = '–';
    metric = { c: 0, p: c.pos[0] };
    drawSpark(c, 0);
    caret.hidden = false;
    live.textContent = `Caso de ${['Ana', 'Martín', 'Sofía'][ci]}: búsqueda «${c.q}».`;
    await wait(500, id);
    for (let i = 1; i <= c.q.length; i++) { qEl.textContent = c.q.slice(0, i); await wait(38 + Math.random() * 46, id); }
    await wait(380, id);
    caret.hidden = true;
    for (const el of order) { el.classList.remove('hide'); await wait(70, id); }
    setMetrics(c, 0, true);
    drawSpark(c, 3);
    await wait(1200, id);
    for (const [k, to] of STEPS) {
      moveMe(to);
      setMetrics(c, k, true);
      drawSpark(c, 3 * (k + 1));
      await wait(1350, id);
    }
    live.textContent = `Su web llegó al primer puesto: de ${fmt(c.clicks[0])} a ${fmt(c.clicks[3])} clics al mes en la simulación.`;
    await wait(2800, id);
  }

  async function loop() {
    const id = ++run;
    try {
      for (;;) { await play(id); ci = (ci + 1) % CASES.length; }
    } catch (e) { if (e !== STOP) throw e; }
  }

  chips.forEach((b) => b.addEventListener('click', () => {
    ci = Number(b.dataset.case);
    if (still) showFinal(); else loop();
  }));
  replay?.addEventListener('click', () => { if (still) showFinal(); else loop(); });

  if (still) showFinal(); else loop();
}
