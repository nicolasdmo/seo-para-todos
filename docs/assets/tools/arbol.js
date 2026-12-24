// Árboles de decisión: "¿indexar o no?" y "diagnóstico de una caída de tráfico".
import { $, esc, icon, css, copyButton, say } from '../kit.js?v=7dcb6a00';

const TREES = {
  indexar: {
    start: 'q1',
    q1: { q: '¿Esta página le sirve a alguien que llega desde Google?', help: 'Piensa en una persona que no conoce tu web y hace una búsqueda.', o: [['Sí, responde a algo que la gente busca', 'q2'], ['No, es de uso interno o de trámite', 'q4']] },
    q2: { q: '¿Tienes otra página con el mismo contenido, o casi igual?', help: 'Por ejemplo, la misma página con y sin parámetros, o dos artículos sobre lo mismo.', o: [['Sí', 'q3'], ['No, es única', 'rIndex']] },
    q3: { q: '¿Necesitas que las dos sigan existiendo?', help: 'Pasa con las variantes de un producto (talles, colores) o con las URLs de filtros.', o: [['Sí, las dos tienen que funcionar', 'rCanon'], ['No, una sobra', 'r301']] },
    q4: { q: '¿La página sigue existiendo o ya no?', o: [['Sigue existiendo (carrito, gracias por tu compra, búsquedas internas…)', 'q5'], ['La borré y la reemplacé por otra', 'r301'], ['La borré y no tiene reemplazo', 'r404']] },
    q5: { q: '¿Qué te preocupa más?', o: [['Que aparezca en los resultados de Google', 'rNoindex'], ['Que Google pierda tiempo rastreando miles de URLs parecidas', 'rRobots']] },
    rIndex: { r: 'Déjala indexable', t: 'Es una página útil y única: tiene que poder aparecer en Google.', steps: ['No le pongas noindex ni la bloquees en robots.txt.', 'Inclúyela en el sitemap.', 'Enlázala desde otras páginas de tu web para que Google la encuentre rápido.'], code: '<!-- No hace falta ninguna etiqueta: por defecto, se indexa. Si tu tema pone algo, que sea esto: -->\n<meta name="robots" content="index, follow">' },
    rCanon: { r: 'Usa una etiqueta canonical', t: 'Las dos siguen funcionando, pero le dices a Google cuál es la principal. Así no compiten entre sí y la fuerza se concentra en una.', steps: ['Pon la etiqueta en la página duplicada (y también en la principal, apuntando a sí misma).', 'Usa siempre la URL completa, con https.', 'Enlaza internamente a la versión principal.'], code: '<link rel="canonical" href="https://tuweb.com/pagina-principal/">' },
    r301: { r: 'Redirige con una 301', t: 'Una redirección permanente lleva a personas y buscadores a la página buena y le traspasa casi toda la fuerza de la vieja.', steps: ['Redirige a la página más parecida, no a la portada.', 'Actualiza los enlaces internos para que apunten directo a la nueva.', 'En WordPress lo hace un plugin como Redirection; en tiendas, desde el panel.'], code: '# En el archivo .htaccess (servidores Apache)\nRedirect 301 /pagina-vieja/ https://tuweb.com/pagina-nueva/' },
    r404: { r: 'Deja que devuelva un error 404 o 410', t: 'Si no hay nada parecido que ofrecer, un error es lo correcto. Google la irá quitando del índice. Un 410 avisa que la borraste a propósito.', steps: ['Sácala del sitemap y quita los enlaces internos que apuntan a ella.', 'Si tenía enlaces externos valiosos, valora redirigirla a una página relacionada.', 'Ten una página 404 amable, con buscador y enlaces útiles.'], code: '# En .htaccess: avisar que ya no existe (410)\nRedirect gone /producto-descatalogado/' },
    rNoindex: { r: 'Usa noindex', t: 'La página sigue funcionando para quien llega desde tu web, pero no aparecerá en Google.', steps: ['No la bloquees en robots.txt: si Google no puede entrar, no ve el noindex.', 'Usa «noindex, follow» para que siga los enlaces de la página.', 'En WordPress, Yoast o Rank Math lo hacen con una casilla.'], code: '<meta name="robots" content="noindex, follow">' },
    rRobots: { r: 'Bloquea esas URLs en robots.txt', t: 'Robots.txt le pide a Google que no rastree ciertas rutas. Sirve para que no gaste tiempo en miles de combinaciones de filtros o búsquedas internas.', steps: ['Ojo: robots.txt no quita páginas del índice. Si ya están indexadas, primero ponles noindex, espera a que salgan y recién después bloquéalas.', 'Nunca bloquees tus archivos CSS o JavaScript.', 'Prueba el archivo con el informe de robots.txt de Search Console.'], code: 'User-agent: *\nDisallow: /buscar\nDisallow: /*?orden=\nDisallow: /*?filtro=' },
  },
  caida: {
    start: 'q1',
    q1: { q: '¿La caída se ve en Search Console o solo en Google Analytics?', help: 'Compara los clics de Search Console con las visitas orgánicas de Analytics en las mismas fechas.', o: [['Solo en Analytics', 'rMedicion'], ['También en Search Console', 'q2']] },
    q2: { q: '¿Pasó algo parecido en las mismas fechas del año pasado?', help: 'En Search Console, usa «Comparar» con el mismo período del año anterior.', o: [['Sí, es la misma época', 'rTemporada'], ['No, esto es nuevo', 'q3']] },
    q3: { q: '¿Cambiaste algo en la web en los días anteriores?', help: 'Migración, rediseño, cambio de URLs, de tema, de plugin de SEO, de hosting…', o: [['Sí', 'rTecnico'], ['No, nada', 'q4']] },
    q4: { q: '¿Coincide con una actualización de Google?', help: 'Consulta el panel de estado de la Búsqueda de Google (status.search.google.com).', o: [['Sí, coincide', 'q5'], ['No coincide con ninguna', 'q7']] },
    q5: { q: '¿Cayó toda la web o solo algunas páginas?', help: 'En Search Console, mira la pestaña «Páginas» del informe de rendimiento.', o: [['Toda la web, de golpe', 'q6'], ['Solo algunas páginas', 'rParcial']] },
    q6: { q: '¿Tienes un aviso en Search Console, en «Seguridad y acciones manuales»?', o: [['Sí, hay una acción manual', 'rManual'], ['No, está vacío', 'rCore']] },
    q7: { q: '¿Bajaron los clics, pero las impresiones y la posición se mantienen?', o: [['Sí, me ven igual pero me cliquean menos', 'rSerp'], ['No, bajé de posición', 'rCompe']] },
    rMedicion: { r: 'Probablemente es un problema de medición', t: 'Si Search Console no muestra la caída, Google te sigue enviando visitas: lo que falla es cómo las mides.', steps: ['Revisa que el código de Google Analytics siga instalado en todas las páginas.', 'Mira si cambiaste el banner de cookies: muchas personas rechazan la medición.', 'Revisa filtros, cambios de tema o de plugins que pudieron quitar el código.'] },
    rTemporada: { r: 'Es estacionalidad', t: 'Muchas búsquedas suben y bajan con las estaciones, las fiestas o las vacaciones. No es un problema tuyo.', steps: ['Compara siempre con el mismo período del año anterior.', 'Consulta Google Trends para ver la curva del interés.', 'Prepara y actualiza el contenido de temporada uno o dos meses antes del pico.'] },
    rTecnico: { r: 'Revisa primero lo que cambiaste', t: 'La mayoría de las caídas bruscas tienen una causa técnica reciente. Es la buena noticia: suele tener arreglo.', steps: ['Busca un noindex accidental o la casilla «Disuadir a los motores de búsqueda» marcada.', 'Revisa robots.txt, las redirecciones 301 de las URLs viejas y las etiquetas canonical.', 'En Search Console, mira el informe «Páginas» y usa «Inspeccionar URL» en tus páginas más importantes.'], code: '# Comprueba el código de respuesta y las redirecciones de una URL\ncurl -I https://tuweb.com/pagina-importante/' },
    rParcial: { r: 'Una actualización afectó a ciertas páginas', t: 'Google reevaluó algunas páginas. Compara las que cayeron con las que ganaron posiciones, tuyas y de la competencia.', steps: ['Busca qué tienen en común las páginas que cayeron: tipo, tema, antigüedad, calidad.', 'Mira qué muestra ahora Google para esas búsquedas: ¿cambió la intención?', 'Mejora, actualiza o fusiona esas páginas. No cambies todo a ciegas.'] },
    rManual: { r: 'Tienes una acción manual', t: 'Un revisor de Google detectó algo que va contra sus políticas. El aviso dice qué es y a qué páginas afecta.', steps: ['Lee el aviso con calma y corrige el problema en todas las páginas afectadas.', 'Documenta lo que hiciste (por ejemplo, qué enlaces quitaste o desautorizaste).', 'Envía una solicitud de reconsideración desde el mismo informe. La respuesta puede tardar semanas.'] },
    rCore: { r: 'Te afectó una actualización principal (core update)', t: 'No hay una penalización ni un arreglo rápido: Google cambió cómo valora la utilidad de las páginas.', steps: ['Revisa tus páginas con honestidad: ¿son útiles, originales y fiables? ¿Muestran experiencia real?', 'Mejora o elimina el contenido flojo, desactualizado o hecho solo para posicionar.', 'Los cambios suelen notarse en la siguiente actualización principal, meses después.'] },
    rSerp: { r: 'Cambió la página de resultados', t: 'Te siguen viendo, pero ahora hay algo que se lleva los clics: un resumen con IA, más anuncios, un carrusel de videos o de productos.', steps: ['Busca tus palabras clave y mira qué apareció arriba de tu resultado.', 'Mejora el título y la descripción para destacar entre lo que hay.', 'Apunta también a búsquedas donde la gente sigue haciendo clic, como las comparativas o las locales.'] },
    rCompe: { r: 'Te superó la competencia', t: 'Otra página responde mejor, es más nueva o tiene más reputación para esa búsqueda.', steps: ['Mira quién te pasó y qué ofrece que tú no.', 'Actualiza tu página: datos al día, ejemplos propios, mejor estructura y respuesta más directa.', 'Refuerza los enlaces internos hacia esa página y busca algún enlace externo de calidad.'] },
  },
};

export default function arbol(root, { arg }) {
  css('arbol', `
  .ar-path { list-style: none; margin: 0 0 14px; padding: 0; display: grid; gap: 6px; }
  .ar-path li { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 8px; font-size: 14.5px; }
  .ar-path li::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--slate); margin: 6px 0 0 7px; }
  .ar-path button { text-align: left; border: 0; background: none; padding: 0; cursor: pointer; color: var(--ink-2); }
  .ar-path button:hover { color: var(--ink); text-decoration: underline; }
  .ar-path b { color: var(--ink); font-weight: 650; }
  .ar-q { font: 600 22px/1.25 var(--serif); margin: 0 0 6px; }
  .ar-help { margin: 0 0 14px; font-size: 14.5px; color: var(--muted); }
  .ar-opts { display: grid; gap: 8px; }
  .ar-opt { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 50px; padding: 10px 16px; border-radius: 10px; border: 1.5px solid var(--rule-2); background: var(--bg); text-align: left; cursor: pointer; font-weight: 600; font-size: 15.5px; }
  .ar-opt:hover { border-color: var(--ink); }
  .ar-opt .ico { color: var(--muted); }
  .ar-res { padding: 18px 20px; border-radius: 12px; background: var(--bg); box-shadow: inset 0 0 0 1.5px var(--slate); }
  .ar-res h4 { display: flex; align-items: center; gap: 10px; margin: 0 0 6px !important; font-size: 20px !important; }
  .ar-res h4 .ico { color: var(--slate); width: 24px; height: 24px; }
  .ar-res ol { margin: 10px 0 0; padding-left: 1.3rem; } .ar-res li { font-size: 15.5px; }
  .ar-code { position: relative; margin-top: 14px; }
  .ar-code pre { margin: 0; padding-right: 110px; white-space: pre-wrap; }
  .ar-again { margin-top: 14px; }
  `);
  const T = TREES[arg] || TREES.indexar;
  let path = []; // [nodo, índice de opción]
  let cur = T.start;

  function render(focus) {
    const n = T[cur];
    const crumbs = path.map(([id, oi], k) => `<li><button type="button" data-back="${k}">${esc(T[id].q)} <b>${esc(T[id].o[oi][0])}</b></button></li>`).join('');
    let body;
    if (n.r) {
      body = `<div class="ar-res" tabindex="-1"><h4>${icon('check')}${esc(n.r)}</h4><p>${esc(n.t)}</p>${n.steps ? `<ol>${n.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}${n.code ? '<div class="ar-code"><pre><code></code></pre></div>' : ''}</div>
      <div class="row ar-again"><button type="button" class="btn btn-s" data-reset>${icon('replay')}Empezar de nuevo</button></div>`;
    } else {
      body = `<div class="ar-step" tabindex="-1"><p class="ar-q">${esc(n.q)}</p>${n.help ? `<p class="ar-help">${esc(n.help)}</p>` : ''}<div class="ar-opts">${n.o.map(([t], i) => `<button type="button" class="ar-opt" data-o="${i}"><span>${esc(t)}</span>${icon('arrowR')}</button>`).join('')}</div></div>`;
    }
    root.innerHTML = `${crumbs ? `<ol class="ar-path" aria-label="Tus respuestas">${crumbs}</ol>` : ''}${body}<p class="sr" id="ar-live" aria-live="polite"></p>`;
    if (n.code) {
      $('.ar-code code', root).textContent = n.code;
      $('.ar-code', root).append(copyButton(() => n.code));
    }
    if (focus) { $('.ar-res, .ar-step', root)?.focus({ preventScroll: true }); say($('#ar-live', root), n.r ? `Resultado: ${n.r}` : n.q); }
  }

  root.addEventListener('click', (e) => {
    const o = e.target.closest('[data-o]');
    if (o) { const oi = Number(o.dataset.o); path.push([cur, oi]); cur = T[cur].o[oi][1]; render(true); return; }
    const b = e.target.closest('[data-back]');
    if (b) { const k = Number(b.dataset.back); cur = path[k][0]; path = path.slice(0, k); render(true); return; }
    if (e.target.closest('[data-reset]')) { path = []; cur = T.start; render(true); }
  });
  render(false);
}
