// Juego: clasificar búsquedas según la intención de quien busca.
import { $, $$, esc, icon, css, say } from '../kit.js?v=7dcb6a00';

const BUCKETS = [
  { id: 'info', n: 'Informacional', d: 'Quiere aprender o resolver una duda', i: 'book' },
  { id: 'com', n: 'Comercial', d: 'Compara antes de decidir', i: 'listcheck' },
  { id: 'tra', n: 'Transaccional', d: 'Quiere comprar o contratar ya', i: 'cart' },
  { id: 'loc', n: 'Local', d: 'Busca algo cerca', i: 'pin' },
  { id: 'nav', n: 'Navegacional', d: 'Quiere ir a un sitio concreto', i: 'compass' },
];
const QUERIES = [
  { q: 'cómo quitar manchas de cera de la ropa', a: 'info', why: 'Quiere aprender a hacer algo: le sirve un tutorial paso a paso.' },
  { q: 'qué vacunas necesita un gato', a: 'info', why: 'Busca información: una guía con el calendario de vacunas responde mejor que una tienda.' },
  { q: 'por qué mi vela hace un túnel', a: 'info', why: 'Es una duda: necesita una explicación y una solución.' },
  { q: 'mejores cafeteras italianas', a: 'com', why: '«Mejores» indica que compara antes de decidir: espera una comparativa o un ranking.' },
  { q: 'tiendanube o shopify', a: 'com', why: 'Está eligiendo entre dos opciones: quiere una comparación honesta.' },
  { q: 'opiniones cafetera bialetti venus', a: 'com', why: 'Ya tiene un modelo en mente y busca reseñas antes de comprar.' },
  { q: 'comprar velas de soja online', a: 'tra', why: '«Comprar» lo dice todo: quiere una tienda con precio y botón de compra.' },
  { q: 'cafetera bialetti 6 tazas precio', a: 'tra', why: 'Modelo exacto y «precio»: está lista para comprar.' },
  { q: 'veterinaria abierta ahora', a: 'loc', why: 'Necesita un lugar cercano y abierto: Google muestra el mapa con negocios.' },
  { q: 'cerrajero en palermo', a: 'loc', why: 'Busca un servicio en una zona concreta: ganan las fichas de Google y las webs locales.' },
  { q: 'youtube', a: 'nav', why: 'Quiere entrar a un sitio concreto. Competir por esta búsqueda no tiene sentido.' },
  { q: 'gmail iniciar sesión', a: 'nav', why: 'Ya sabe a qué página quiere ir: es navegacional.' },
];
const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export default function intencion(root) {
  css('intencion', `
  .in-help { margin: 0 0 12px; font-size: 15px; color: var(--ink-2); }
  .in-pool { display: flex; flex-wrap: wrap; gap: 8px; min-height: 58px; padding: 10px; border-radius: 12px; border: 1.5px dashed var(--rule-2); margin-bottom: 14px; }
  .in-pool:empty::before { content: "Ya clasificaste todas. Pulsa «Comprobar»."; color: var(--muted); font-size: 15px; align-self: center; padding: 0 6px; }
  .in-c { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 6px 13px; border-radius: 8px; border: 1px solid var(--rule-2); background: var(--bg); cursor: grab; font-size: 15px; font-weight: 550; text-align: left; line-height: 1.3; box-shadow: 0 1px 0 var(--rule); }
  .in-c:hover { border-color: var(--ink); }
  .in-c[aria-pressed="true"] { border-color: var(--red); box-shadow: 0 0 0 2px var(--red); }
  .in-c.ok { border-color: var(--slate); } .in-c.mal { border-color: var(--red); background: var(--red-soft); }
  .in-c .ico { width: 16px; height: 16px; stroke-width: 2.6; }
  .in-c.ok .ico { color: var(--slate-ink); } .in-c.mal .ico { color: var(--red-ink); }
  .in-c small { display: block; font-size: 12.5px; font-weight: 600; color: var(--red-ink); }
  .in-bk { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; }
  .in-b { border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule); padding: 0 0 8px; transition: box-shadow .15s; }
  .in-b.over, .in-b.ready:hover { box-shadow: inset 0 0 0 2px var(--red); }
  .in-bh { display: grid; grid-template-columns: 28px minmax(0, 1fr); gap: 2px 8px; width: 100%; padding: 12px 12px 8px; border: 0; background: none; text-align: left; cursor: pointer; border-radius: 12px 12px 0 0; }
  .in-bh .ico { grid-row: span 2; width: 24px; height: 24px; color: var(--red); margin-top: 2px; }
  .in-bh b { font-size: 15.5px; } .in-bh span { font-size: 13px; color: var(--muted); line-height: 1.35; }
  .in-bl { display: flex; flex-direction: column; gap: 6px; padding: 0 8px; min-height: 44px; }
  .in-bl .in-c { width: 100%; font-size: 14px; }
  .in-acts { margin-top: 16px; gap: 10px; }
  .in-st { font-size: 15px; color: var(--ink-2); }
  .in-res strong { font-size: 22px; }
  .in-res ul { margin: 10px 0 0; padding-left: 1.2rem; } .in-res li { font-size: 15px; }
  `);

  let order = shuffle(QUERIES.map((_, i) => i));
  let place = {}; // índice de búsqueda → id de caja
  let picked = null, checked = false;

  root.innerHTML = `
  <p class="in-help">Toca una búsqueda y después la caja donde va. En la computadora también puedes arrastrarla.</p>
  <div class="in-pool" id="in-pool" aria-label="Búsquedas sin clasificar"></div>
  <div class="in-bk">${BUCKETS.map((b) => `<div class="in-b" data-b="${b.id}"><button type="button" class="in-bh" data-b="${b.id}">${icon(b.i)}<b>${b.n}</b><span>${b.d}</span></button><div class="in-bl"></div></div>`).join('')}</div>
  <div class="row in-acts"><button type="button" class="btn btn-p btn-s" id="in-ok">${icon('check')}Comprobar</button><button type="button" class="btn btn-s" id="in-re">${icon('replay')}Mezclar y empezar de nuevo</button><span class="in-st" id="in-st" aria-live="polite"></span></div>
  <div class="out in-res" id="in-out" hidden></div>`;

  const pool = $('#in-pool', root), st = $('#in-st', root), out = $('#in-out', root);

  function chip(i) {
    const q = QUERIES[i];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'in-c';
    b.dataset.i = i;
    b.draggable = true;
    b.setAttribute('aria-pressed', String(picked === i));
    let extra = '';
    if (checked && place[i]) {
      const good = place[i] === q.a;
      b.classList.add(good ? 'ok' : 'mal');
      extra = good ? '' : `<small>Era ${BUCKETS.find((x) => x.id === q.a).n.toLowerCase()}</small>`;
      b.innerHTML = `${icon(good ? 'check' : 'x')}<span>«${esc(q.q)}»${extra}</span>`;
      b.setAttribute('aria-label', `«${q.q}»: ${good ? 'correcto' : `incorrecto, era ${BUCKETS.find((x) => x.id === q.a).n}`}`);
    } else b.innerHTML = `<span>«${esc(q.q)}»</span>`;
    return b;
  }

  function render() {
    pool.replaceChildren(...order.filter((i) => !place[i]).map(chip));
    $$('.in-b', root).forEach((box) => {
      box.querySelector('.in-bl').replaceChildren(...order.filter((i) => place[i] === box.dataset.b).map(chip));
      box.classList.toggle('ready', picked !== null);
    });
    const left = order.filter((i) => !place[i]).length;
    if (!checked) st.textContent = left ? `Faltan ${left} por clasificar.` : 'Listo: pulsa «Comprobar».';
  }

  function put(i, bucket) {
    if (bucket) place[i] = bucket; else delete place[i];
    picked = null;
    if (checked) { checked = false; out.hidden = true; }
    render();
    const name = bucket ? BUCKETS.find((b) => b.id === bucket).n : 'sin clasificar';
    say(st, `«${QUERIES[i].q}» en ${name}. ${order.filter((x) => !place[x]).length} por clasificar.`);
  }

  root.addEventListener('click', (e) => {
    const c = e.target.closest('.in-c');
    if (c) { const i = Number(c.dataset.i); picked = picked === i ? null : i; render(); root.querySelector(`.in-c[data-i="${i}"]`)?.focus(); return; }
    const bh = e.target.closest('.in-b');
    if (bh && picked !== null) { put(picked, bh.dataset.b); return; }
    if (e.target.closest('#in-pool') && picked !== null) put(picked, null);
  });
  // Arrastrar y soltar (escritorio)
  root.addEventListener('dragstart', (e) => { const c = e.target.closest('.in-c'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.i); e.dataTransfer.effectAllowed = 'move'; } });
  root.addEventListener('dragover', (e) => { const z = e.target.closest('.in-b, #in-pool'); if (z) { e.preventDefault(); z.classList.add('over'); } });
  root.addEventListener('dragleave', (e) => { const z = e.target.closest('.in-b, #in-pool'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  root.addEventListener('drop', (e) => {
    const z = e.target.closest('.in-b, #in-pool');
    if (!z) return;
    e.preventDefault();
    z.classList.remove('over');
    const i = Number(e.dataTransfer.getData('text/plain'));
    if (Number.isInteger(i)) put(i, z.id === 'in-pool' ? null : z.dataset.b);
  });

  $('#in-ok', root).addEventListener('click', () => {
    checked = true;
    picked = null;
    const total = QUERIES.length;
    const good = order.filter((i) => place[i] === QUERIES[i].a).length;
    const missing = order.filter((i) => !place[i]).length;
    render();
    const wrong = order.filter((i) => place[i] && place[i] !== QUERIES[i].a);
    out.hidden = false;
    out.innerHTML = `<p><strong>${good} de ${total}</strong> ${good === total ? '· Perfecto: ya piensas como Google.' : good >= 9 ? '· Muy bien.' : '· Repasa las que fallaste.'}</p>
      ${missing ? `<p>Te faltaron ${missing} por clasificar.</p>` : ''}
      ${wrong.length ? `<ul>${wrong.map((i) => `<li><b>«${esc(QUERIES[i].q)}»</b>: ${esc(QUERIES[i].why)}</li>`).join('')}</ul>` : ''}
      <p class="ex">Algunas búsquedas mezclan intenciones. Ante la duda, mira qué muestra Google en los primeros resultados: esa es la respuesta.</p>`;
    say(st, `Acertaste ${good} de ${total}.`);
  });
  $('#in-re', root).addEventListener('click', () => { order = shuffle(order); place = {}; picked = null; checked = false; out.hidden = true; render(); });
  render();
}
