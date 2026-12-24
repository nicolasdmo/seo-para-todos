// Velocidad en cámara lenta: un salto de diseño (CLS) y una foto que tarda (LCP).
import { $, $$, icon, css, fmt, reduced, sleep } from '../kit.js?v=7dcb6a00';

const AD_H = 220; // alto del anuncio en px (igual que en el CSS)
// Frames a 0, 1, ... 6 s: cada uno ocupa 1/7 del ancho y su centro marca su segundo
const xAt = (t) => ((t + 0.5) / 7) * 100;
const status = (v, good, bad) => (v <= good ? ['g', 'check', 'Bueno'] : v <= bad ? ['w', 'alert', 'Mejorable'] : ['b', 'x', 'Malo']);
const badge = ([c, i, t], label) => `<span class="cl-bd ${c}">${icon(i)}${label} · ${t}</span>`;

export default function cls(root) {
  css('cls', `
  .cl-g { display: grid; gap: 22px; align-items: start; }
  @container (min-width: 640px) { .cl-g { grid-template-columns: 280px minmax(0, 1fr); } }
  .cl-ph { position: relative; width: 272px; margin: 0 auto; padding: 14px 6px; border-radius: 34px; background: #1b2329; box-shadow: 0 18px 40px -18px rgba(0,0,0,.45); }
  .cl-scr { position: relative; height: 480px; overflow: hidden; border-radius: 24px; background: #fff; color: #121212; font: 13px/1.4 var(--sans); }
  .cl-hd { height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 14px; border-bottom: 1px solid #e6e9eb; font-weight: 700; font-size: 13px; }
  .cl-hd i { width: 18px; height: 18px; border-radius: 5px; background: #e3120b; display: block; }
  .cl-img { height: 84px; margin: 10px 12px 0; border-radius: 10px; background: linear-gradient(135deg, #f6ead5, #e9d3ae); display: grid; place-items: center; }
  .cl-img svg { width: 40px; height: 40px; }
  .cl-ti { margin: 10px 14px 0; font-weight: 700; font-size: 15px; }
  .cl-pr { margin: 2px 14px 10px; color: #4d5156; }
  .cl-ad { height: 0; margin: 0 12px; overflow: hidden; border-radius: 10px; background: #fff7d6; color: #5a4300; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 6px; text-align: center; font-weight: 700; transition: height 70ms linear; }
  .cl-ad.res { height: 220px; background: repeating-linear-gradient(45deg, #f2f4f5, #f2f4f5 8px, #e9ecee 8px, #e9ecee 16px); color: #7a858c; font-weight: 600; }
  .cl-ad.on { height: 220px; background: #fff3c4; color: #5a4300; }
  .cl-ad small { font-size: 11px; font-weight: 700; padding: 2px 6px; border-radius: 4px; background: #5a4300; color: #fff3c4; }
  .cl-ad b { font-size: 19px; line-height: 1.2; max-width: 190px; }
  .cl-ad span.btn-ad { padding: 6px 14px; border-radius: 6px; background: #5a4300; color: #fff3c4; font-size: 13px; }
  .cl-buy { display: block; width: calc(100% - 24px); margin: 10px 12px; height: 44px; border: 0; border-radius: 8px; background: #e3120b; color: #fff; font: 700 15px var(--sans); }
  .cl-desc { margin: 4px 14px; display: grid; gap: 7px; } .cl-desc i { display: block; height: 8px; border-radius: 4px; background: #e6e9eb; } .cl-desc i:nth-child(2) { width: 85%; } .cl-desc i:nth-child(4) { width: 60%; }
  .cl-f { position: absolute; left: 0; top: 0; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; background: rgba(18, 18, 18, .28); box-shadow: 0 0 0 3px rgba(255, 255, 255, .9), 0 0 0 5px rgba(18, 18, 18, .35); opacity: 0; pointer-events: none; transition: transform .7s cubic-bezier(.3,.7,.2,1), opacity .2s; z-index: 5; }
  .cl-f.on { opacity: 1; }
  .cl-f.tap { animation: cltap .35s ease-out; }
  @keyframes cltap { 50% { scale: .7; } }
  .cl-ctl { display: grid; gap: 12px; }
  .cl-msg { min-height: 3.2em; margin: 0; font-size: 16px; }
  .cl-bd { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 6px; font-size: 14px; font-weight: 700; color: #121212; white-space: nowrap; }
  .cl-bd .ico { width: 15px; height: 15px; stroke-width: 2.6; }
  .cl-bd.g { background: var(--good); } .cl-bd.w { background: var(--warn); } .cl-bd.b { background: var(--bad); }
  .cl-sep { border: 0; border-top: 1px solid var(--rule); margin: 30px 0 22px; }
  .lc { display: grid; gap: 14px; }
  .lc-n { margin: 0 0 6px; font-size: 14.5px; color: var(--ink-2); } .lc-n b { color: var(--ink); }
  .lc-track { position: relative; }
  .lc-strip { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 6px; }
  .lc-fr { aspect-ratio: 3 / 4; border-radius: 6px; background: #fff; box-shadow: inset 0 0 0 1px var(--rule-2); padding: 12% 10%; display: grid; align-content: start; gap: 6%; transition: opacity .2s; }
  .lc-fr i { display: block; height: 6%; min-height: 3px; border-radius: 2px; background: #d9dee2; }
  .lc-fr .ph { height: auto; aspect-ratio: 4 / 3; border-radius: 4px; background: #eef1f3; }
  .lc-fr.full .ph { background: linear-gradient(135deg, #f6ead5, #e3c48f); }
  .lc-fr.blank i { visibility: hidden; }
  .lc.playing .lc-fr { opacity: .18; } .lc.playing .lc-fr.seen { opacity: 1; }
  .lc-mk { position: absolute; top: -6px; bottom: -6px; width: 2px; background: var(--ink); }
  .lc-mk span { position: absolute; top: 100%; transform: translateX(-50%); margin-top: 6px; }
  .lc-row { padding-bottom: 38px; }
  .lc-ax { position: relative; height: 20px; font-size: 12.5px; color: var(--muted); border-top: 1px solid var(--rule-2); }
  .lc-ax span { position: absolute; top: 4px; transform: translateX(-50%); }
  .lc-th { display: flex; gap: 2px; height: 26px; margin-top: 4px; }
  .lc-th span { display: flex; align-items: center; gap: 5px; padding: 0 8px; border-radius: 4px; font-size: 12.5px; font-weight: 700; color: #121212; overflow: hidden; white-space: nowrap; }
  .lc-th .ico { width: 14px; height: 14px; stroke-width: 2.6; flex: none; }
  .lc-th .g { background: var(--good); } .lc-th .w { background: var(--warn); } .lc-th .b { background: var(--bad); }
  .lc-ph { position: absolute; top: -8px; bottom: -8px; width: 2px; background: var(--red); left: 0; opacity: 0; }
  .lc.playing .lc-ph { opacity: 1; }
  `);

  root.innerHTML = `
  <h4 class="cl-h">El salto que te hace tocar otra cosa (CLS)</h4>
  <div class="cl-g">
    <div class="cl-ph" aria-hidden="true">
      <div class="cl-scr" id="cl-scr">
        <div class="cl-hd"><i></i>Velas del Sur</div>
        <div class="cl-img"><svg viewBox="0 0 48 48"><use href="#p-sofia"/></svg></div>
        <p class="cl-ti">Vela de soja · Lavanda</p>
        <p class="cl-pr">$ 8.900 · 40 h de duración</p>
        <div class="cl-ad" id="cl-ad"></div>
        <button class="cl-buy" type="button" tabindex="-1">Comprar</button>
        <div class="cl-desc"><i></i><i></i><i></i><i></i></div>
      </div>
      <div class="cl-f" id="cl-f"></div>
    </div>
    <div class="cl-ctl">
      <p>Una persona está por tocar «Comprar». Justo antes, se carga un anuncio que no tenía su espacio reservado y empuja todo hacia abajo.</p>
      <label class="chk"><input type="checkbox" id="cl-res">Reservar el espacio del anuncio de antemano</label>
      <div class="row"><button type="button" class="btn btn-p btn-s" id="cl-go">${icon('play')}Reproducir</button></div>
      <p class="cl-msg" id="cl-msg" aria-live="polite">Pulsa «Reproducir» para ver qué pasa.</p>
      <p class="ex">El CLS mide cuánto se mueve lo que ya estaba en pantalla. Por debajo de 0,1 es bueno y por encima de 0,25, malo. Se arregla dando medidas fijas (ancho y alto) a imágenes, videos y anuncios.</p>
    </div>
  </div>
  <hr class="cl-sep">
  <h4 class="cl-h">La foto que tarda en aparecer (LCP)</h4>
  <p>Cada recuadro muestra la pantalla un segundo después del anterior. El LCP es el momento en que aparece el elemento más grande, casi siempre la foto principal.</p>
  <div class="lc" id="lc">
    ${[['Foto original', 'JPG de 4 MB, sin optimizar', 5.8], ['Foto optimizada', 'WebP de 180 KB, comprimida y con medidas fijas', 1.9]].map(([n, d, l]) => `
    <div class="lc-row"><p class="lc-n"><b>${n}:</b> ${d}</p>
      <div class="lc-track"><div class="lc-strip">${[0, 1, 2, 3, 4, 5, 6].map((t) => `<div class="lc-fr ${t < 0.6 ? 'blank' : t >= l ? 'full' : 'text'}" data-t="${t}"><i style="width:55%"></i><i class="ph"></i><i></i><i style="width:80%"></i><i style="width:65%"></i></div>`).join('')}</div>
        <div class="lc-mk" style="left:calc(${xAt(l)}% - 1px)">${badge(status(l, 2.5, 4), `LCP ${fmt(l, 1)} s`).replace('class="cl-bd', `class="cl-bd lc-b${xAt(l) > 75 ? ' end' : ''}`)}</div>
        <div class="lc-ph"></div>
      </div>
    </div>`).join('')}
    <div><div class="lc-ax">${[0, 1, 2, 3, 4, 5, 6].map((t) => `<span style="left:${xAt(t)}%">${t} s</span>`).join('')}</div>
      <div class="lc-th" aria-label="Umbrales del LCP: hasta 2,5 segundos es bueno, de 2,5 a 4 es mejorable, más de 4 es malo"><span class="g" style="flex:3">${icon('check')}Bueno</span><span class="w" style="flex:1.5">${icon('alert')}Mejorable</span><span class="b" style="flex:2.5">${icon('x')}Malo</span></div></div>
    <div class="row"><button type="button" class="btn btn-s" id="lc-go">${icon('play')}Ver en cámara lenta</button></div>
  </div>
  <p class="ex">Tiempos ilustrativos para una conexión móvil lenta. Los umbrales (2,5 y 4 segundos) son los que usa Google en sus Core Web Vitals.</p>`;

  css('cls-b', `.lc-mk .lc-b { position: absolute; top: 100%; left: 0; transform: translateX(-50%); margin-top: 8px; font-size: 13px; padding: 3px 8px; } .lc-mk .lc-b.end { transform: translateX(calc(-100% + 2px)); } .cl-h { margin: 0 0 12px !important; font-size: 18px !important; }`);

  const scr = $('#cl-scr', root), ad = $('#cl-ad', root), finger = $('#cl-f', root), msg = $('#cl-msg', root), res = $('#cl-res', root), go = $('#cl-go', root);
  let run = 0;

  const adHtml = '<small>Anuncio</small><b>Préstamos al instante</b><span class="btn-ad">Pedir ya</span>';
  function reset() {
    ad.className = `cl-ad${res.checked ? ' res' : ''}`;
    ad.innerHTML = res.checked ? 'Espacio reservado para un anuncio' : '';
    finger.className = 'cl-f';
    finger.style.transform = 'translate(136px, 530px)';
  }
  res.addEventListener('change', () => { run++; reset(); msg.textContent = res.checked ? 'Con el espacio reservado, el anuncio ocupa su lugar sin mover nada. Pulsa «Reproducir».' : 'Pulsa «Reproducir» para ver qué pasa.'; });

  go.addEventListener('click', async () => {
    const id = ++run;
    const still = reduced();
    const wait = (ms) => sleep(still ? Math.min(ms, 250) : ms).then(() => { if (id !== run) throw new Error('stop'); });
    try {
      reset();
      go.disabled = true;
      msg.textContent = 'Cargando la página…';
      await wait(350);
      const phone = scr.parentElement.getBoundingClientRect();
      const buy = $('.cl-buy', scr).getBoundingClientRect();
      const tx = buy.left - phone.left + buy.width / 2, ty = buy.top - phone.top + buy.height / 2;
      finger.classList.add('on');
      await wait(60);
      finger.style.transform = `translate(${tx}px, ${ty}px)`;
      msg.textContent = 'La persona va a tocar «Comprar»…';
      await wait(800);
      const before = ad.getBoundingClientRect(), H = scr.clientHeight, top = before.top - scr.getBoundingClientRect().top;
      ad.className = 'cl-ad on';
      ad.innerHTML = adHtml;
      await wait(260);
      finger.classList.remove('tap'); void finger.offsetWidth; finger.classList.add('tap');
      const fr = finger.getBoundingClientRect(), ar = ad.getBoundingClientRect();
      const fy = fr.top + fr.height / 2;
      const onAd = fy >= ar.top && fy <= ar.bottom;
      const shift = res.checked ? 0 : ((H - top) / H) * (Math.min(AD_H, H) / H);
      const st = status(shift, 0.1, 0.25);
      msg.innerHTML = onAd
        ? `Tocó el anuncio sin querer: el botón se fue para abajo. ${badge(st, `CLS ${fmt(shift, 2)}`)}`
        : `Tocó «Comprar», como quería. Nada se movió. ${badge(st, `CLS ${fmt(shift, 2)}`)}`;
    } catch { /* se reinició */ } finally { if (id === run) go.disabled = false; }
  });
  reset();

  // LCP en cámara lenta
  const lc = $('#lc', root), lgo = $('#lc-go', root);
  lgo.addEventListener('click', () => {
    const still = reduced(); // sin movimiento suave: avanza de a un segundo
    lc.classList.add('playing');
    $$('.lc-fr', lc).forEach((f) => f.classList.remove('seen'));
    const phs = $$('.lc-ph', lc);
    const t0 = performance.now(), dur = 4800;
    lgo.disabled = true;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), t = still ? Math.floor(k * 6 + 1e-6) : k * 6;
      phs.forEach((p) => { p.style.left = `calc(${xAt(t)}% - 1px)`; });
      $$('.lc-fr', lc).forEach((f) => { if (Number(f.dataset.t) <= t + 0.001) f.classList.add('seen'); });
      if (k < 1) requestAnimationFrame(step);
      else setTimeout(() => { lc.classList.remove('playing'); lgo.disabled = false; }, 900);
    };
    requestAnimationFrame(step);
  });
}
