// Asistente de canibalización: dos páginas tuyas compiten por la misma búsqueda.
import { $, $$, esc, store, css, clamp, fmt } from '../kit.js?v=32e0e528';

const PRESETS = {
  fusion: { n: 'Fusionar', q: 'mejores cafeteras italianas', ua: '/mejores-cafeteras-italianas/', pa: 7, ub: '/cafeteras-italianas-recomendadas/', pb: 24, same: true, other: false },
  google: { n: 'Aceptar a Google', q: 'cómo elegir una cafetera italiana', ua: '/guia-cafeteras-italianas/', pa: 34, ub: '/como-elegir-cafetera-italiana/', pb: 6, same: true, other: false },
  doble: { n: 'No tocar nada', q: 'limpiar cafetera italiana', ua: '/como-limpiar-cafetera-italiana/', pa: 1, ub: '/cafetera-italiana-quemada/', pb: 3, same: true, other: true },
};
const R = {
  noes: ['No es canibalización', 'Son páginas que responden a cosas distintas. Que las dos aparezcan para una búsqueda no es un problema.', ['Asegúrate de que cada título y cada H1 digan claramente de qué trata la página.', 'Enlaza una con otra usando anclas que describan el tema de cada una.']],
  doble: ['No toques nada', 'Tienes dos resultados en el top 3 y uno es el primero. Es un lujo: ocupas más espacio en la página de resultados.', ['No cambies las URLs ni fusiones nada.', 'Revisa que cada página mantenga su propio enfoque.', 'Vigila las posiciones cada mes.']],
  valorar: ['Valora fusionar, con cuidado', 'Las dos están en el top 3, pero ninguna gana. Fusionarlas puede darte el primer puesto o hacerte perder uno de los dos lugares.', ['Primero mejora la página A con lo mejor de B, sin tocar B.', 'Diferencia B para que responda a una intención más concreta.', 'Si en 4 a 6 semanas no cambia nada, fusiona B en A con una redirección 301.']],
  empujar: ['No fusiones todavía: empuja las dos', 'Las dos están en la primera página. Antes de borrar nada, diferéncialas para que cada una responda a una intención concreta.', ['Ajusta el título y el H1 de cada una para que no digan lo mismo.', 'Enlaza a cada página con un texto de enlace distinto.', 'Vuelve a mirar los datos en un mes.']],
  nourge: ['No es urgente', 'A ya está arriba y B casi no aparece, así que no le está quitando mucho.', ['Si B no aporta nada distinto, fusiónala en A con una redirección 301.', 'Si B tiene su propio público, diferéncialas y enlaza de B hacia A.']],
  fusionar: ['Fusiona B en A con una redirección 301', 'B no posiciona y le resta fuerza a A. Juntas, suman.', ['Copia en A lo que B tenga de valioso (datos, fotos, secciones).', 'Redirige B a A con una 301.', 'Cambia los enlaces internos que apuntaban a B para que vayan a A.', 'Quita B del sitemap.']],
  diferenciar: ['Diferencia B en vez de borrarla', 'B trae visitas por otras búsquedas: si la redirigieras, las perderías.', ['Reescribe B para su propia búsqueda y quítale lo que se solapa con A.', 'Enlaza desde B hacia A con el texto de la búsqueda principal.', 'Revisa en Search Console que cada página reciba sus propias consultas.']],
  aceptar: ['Acepta la elección de Google: apuesta por B', 'Google prefiere B para esta búsqueda. Pelear contra esa elección suele salir mal.', ['Optimiza B: título, contenido y enlaces internos.', 'Si A dice lo mismo, fusiona A en B con una 301. Si no, reescribe A para otra búsqueda.', 'Usa B como la página principal del tema.']],
  mejorar: ['Mejora A y dale a Google una señal clara', 'B está mejor posicionada, pero A no está lejos. Puedes ayudar a que Google prefiera la que tú quieres.', ['Refuerza A con contenido más completo y actual.', 'Desde B, enlaza a A con el texto exacto de la búsqueda.', 'Si en 4 a 6 semanas no cambia nada, acepta a B como principal.']],
  ninguna: ['Ninguna funciona: quédate con una', 'Dos páginas a medias no suman una entera. Elige la más completa y concentra el esfuerzo.', ['Elige la página con más enlaces y mejor contenido.', 'Fusiona la otra en ella con una redirección 301.', 'Mejora la elegida hasta que sea la mejor respuesta.']],
};
function decide(a, b, same, other) {
  if (!same) return 'noes';
  if (a <= 3 && b <= 3) return a === 1 || b === 1 ? 'doble' : 'valorar';
  if (a <= 10 && b <= 10) return 'empujar';
  if (a <= 3 && b > 10) return 'nourge';
  if (a <= 10 && b > 10) return other ? 'diferenciar' : 'fusionar';
  if (b <= 10 && a >= 30) return 'aceptar';
  if (b <= 10 && a > 10) return 'mejorar';
  return 'ninguna';
}

export default function canibal(root) {
  css('canibal', `
  .cb-pre { margin-bottom: 14px; gap: 8px; }
  .cb-l { font-size: 14px; color: var(--muted); }
  .cb-pg { display: grid; grid-template-columns: minmax(0, 1fr) 96px; gap: 0 10px; padding: 12px 14px 2px; border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 1px var(--rule); margin-bottom: 10px; }
  .cb-pg h4 { grid-column: 1 / -1; display: flex; align-items: center; gap: 8px; margin: 0 0 8px !important; font-size: 15.5px !important; }
  .cb-tag { width: 24px; height: 24px; border-radius: 50%; display: grid; place-items: center; font: 700 13px var(--sans); color: var(--bg); flex: none; }
  .cb-tag.a { background: var(--s1); } .cb-tag.b { background: var(--s2); }
  .cb-checks { display: grid; gap: 2px; margin: 4px 0 14px; }
  .cb-ruler { position: relative; height: 112px; margin: 4px 18px 0; }
  .cb-line { position: absolute; left: 0; right: 0; top: 74px; height: 4px; border-radius: 4px; background: var(--rule-2); }
  .cb-p1 { position: absolute; left: 0; top: 70px; height: 12px; border-radius: 4px; background: color-mix(in srgb, var(--slate) 38%, transparent); }
  .cb-mk { position: absolute; top: 0; height: 76px; display: flex; flex-direction: column; align-items: center; transform: translateX(-50%); transition: left .45s cubic-bezier(.2,.8,.2,1); }
  .cb-mk.b { padding-top: 34px; z-index: 2; }
  .cb-mk::after { content: ""; flex: 1; width: 2px; }
  .cb-mk::before { content: ""; position: absolute; left: 50%; bottom: -5px; width: 10px; height: 10px; margin-left: -5px; border-radius: 50%; box-shadow: 0 0 0 2px var(--bg); }
  .cb-mk.a::after, .cb-mk.a::before, .cb-mk.a .cb-pill { background: var(--s1); }
  .cb-mk.b::after, .cb-mk.b::before, .cb-mk.b .cb-pill { background: var(--s2); }
  .cb-pill { padding: 5px 10px; border-radius: 999px; font: 700 13px/1 var(--sans); color: var(--bg); white-space: nowrap; }
  .cb-ax { position: absolute; left: 0; right: 0; top: 90px; font-size: 12.5px; color: var(--muted); }
  .cb-ax span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
  .cb-ax span:first-child { transform: none; } .cb-ax span:last-child { transform: translateX(-100%); }
  .cb-cap { margin: 0 18px 12px; font-size: 13px; color: var(--muted); }
  .cb-res h4 { font: 600 22px/1.25 var(--serif) !important; margin: 0 0 6px !important; }
  .cb-res ol { margin: 10px 0 0; padding-left: 1.3rem; } .cb-res li { font-size: 15.5px; }
  .cb-g { display: grid; gap: 18px; }
  @container (min-width: 780px) { .cb-g { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; } }
  `);
  const st = { ...PRESETS.fusion, ...store.get('herr-canibal', {}) };
  const xOf = (p) => `${((clamp(p, 1, 50) - 1) / 49) * 100}%`;

  root.innerHTML = `
  <div class="row cb-pre" role="group" aria-label="Ejemplos"><span class="cb-l">Ejemplos de Martín:</span>${Object.entries(PRESETS).map(([k, p]) => `<button type="button" class="chip" data-p="${k}">${esc(p.n)}</button>`).join('')}</div>
  <div class="cb-g">
    <div>
      <div class="fld"><label for="cb-q">Búsqueda en la que compiten</label><input id="cb-q" data-k="q" autocomplete="off"></div>
      ${['a', 'b'].map((k) => `<div class="cb-pg"><h4><span class="cb-tag ${k}">${k.toUpperCase()}</span>${k === 'a' ? 'La página que quieres que posicione' : 'La otra página'}</h4>
        <div class="fld"><label for="cb-u${k}">URL</label><input id="cb-u${k}" data-k="u${k}" spellcheck="false" autocomplete="off"></div>
        <div class="fld"><label for="cb-p${k}">Posición</label><input id="cb-p${k}" data-k="p${k}" type="number" min="1" max="100" step="1" inputmode="numeric"></div></div>`).join('')}
      <div class="cb-checks">
        <label class="chk"><input type="checkbox" id="cb-same" data-k="same">Las dos responden a lo mismo (misma intención)</label>
        <label class="chk"><input type="checkbox" id="cb-other" data-k="other">B recibe visitas por otras búsquedas que A no cubre</label>
      </div>
    </div>
    <div>
      <div class="cb-ruler" aria-hidden="true"><div class="cb-line"></div><div class="cb-p1" style="width:${xOf(10.5)}"></div>
        <div class="cb-mk a" id="cb-ma"><span class="cb-pill">A · <b></b></span></div><div class="cb-mk b" id="cb-mb"><span class="cb-pill">B · <b></b></span></div>
        <div class="cb-ax">${[1, 10, 20, 30, 40, 50].map((v) => `<span style="left:${xOf(v)}">${v === 1 ? 'Puesto 1' : v === 50 ? '50 o más' : v}</span>`).join('')}</div></div>
      <p class="cb-cap">La franja marca la primera página de Google (puestos 1 a 10).</p>
      <div class="out cb-res" id="cb-res" aria-live="polite"></div>
    </div>
  </div>
  <p class="ex">Las posiciones salen de Search Console: en Rendimiento, filtra por la búsqueda y mira la pestaña «Páginas». Los ejemplos son ficticios.</p>`;

  const fill = () => {
    $('#cb-q', root).value = st.q; $('#cb-ua', root).value = st.ua; $('#cb-ub', root).value = st.ub;
    $('#cb-pa', root).value = st.pa; $('#cb-pb', root).value = st.pb;
    $('#cb-same', root).checked = st.same; $('#cb-other', root).checked = st.other;
  };

  function render() {
    const a = clamp(Math.round(Number(st.pa) || 50), 1, 100), b = clamp(Math.round(Number(st.pb) || 50), 1, 100);
    const ma = $('#cb-ma', root), mb = $('#cb-mb', root);
    ma.style.left = xOf(a); mb.style.left = xOf(b);
    ma.querySelector('b').textContent = a; mb.querySelector('b').textContent = b;
    const [t, d, steps] = R[decide(a, b, st.same, st.other)];
    const q = st.q.trim() ? `para «${esc(st.q.trim())}»` : '';
    $('#cb-res', root).innerHTML = `<h4>${esc(t)}</h4><p>${esc(d)}</p><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <p class="ex">A: ${esc(st.ua || 'página A')} (puesto ${fmt(a)}) · B: ${esc(st.ub || 'página B')} (puesto ${fmt(b)}) ${q}</p>`;
    store.set('herr-canibal', st);
  }

  root.addEventListener('input', (e) => {
    const k = e.target.dataset.k;
    if (!k) return;
    st[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    render();
  });
  $$('[data-p]', root).forEach((b) => b.addEventListener('click', () => { Object.assign(st, PRESETS[b.dataset.p]); fill(); render(); }));
  fill();
  render();
}
