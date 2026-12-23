// SEO para todos — interacciones (sin dependencias)
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  // Tema claro / oscuro
  $('.theme-btn')?.addEventListener('click', () => {
    const root = document.documentElement;
    const oscuroAhora = root.dataset.tema ? root.dataset.tema === 'oscuro' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.tema = oscuroAhora ? 'claro' : 'oscuro';
    guardar('tema', root.dataset.tema);
  });

  // Menú en móvil
  const menuBtn = $('.menu-btn');
  menuBtn?.addEventListener('click', () => {
    const abierto = document.body.classList.toggle('menu-abierto');
    menuBtn.setAttribute('aria-expanded', abierto);
  });
  $$('.sidebar a').forEach((a) => a.addEventListener('click', () => document.body.classList.remove('menu-abierto')));
  $('.sidebar a[aria-current]')?.scrollIntoView({ block: 'center' });

  // Índice de la página: resaltar la sección visible
  const tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const mapa = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) {
          tocLinks.forEach((a) => a.classList.remove('activo'));
          mapa.get(e.target.id)?.classList.add('activo');
        }
      });
    }, { rootMargin: '-80px 0px -70% 0px' });
    mapa.forEach((_, id) => { const el = document.getElementById(id); if (el) obs.observe(el); });
  }

  // Quiz: <div class="quiz" data-ok="b" data-fb-ok="..." data-fb-mal="..."> con botones data-v
  $$('.quiz').forEach((q) => {
    const fb = $('.quiz-fb', q);
    $$('.quiz-opts button', q).forEach((b) => b.addEventListener('click', () => {
      const ok = b.dataset.v === q.dataset.ok;
      $$('.quiz-opts button', q).forEach((x) => x.classList.remove('ok', 'mal'));
      b.classList.add(ok ? 'ok' : 'mal');
      fb.textContent = ok ? '✔ ' + q.dataset.fbOk : '✘ ' + (q.dataset.fbMal || 'Casi. Vuelve a intentarlo.');
    }));
  });

  // Simulador de resultado de Google
  const sim = $('#simulador');
  if (sim) {
    const t = $('#sim-title', sim), d = $('#sim-desc', sim), u = $('#sim-url', sim);
    const cortar = (txt, max) => (txt.length > max ? txt.slice(0, max - 1).trimEnd() + '…' : txt);
    const medidor = (el, len, min, max) => {
      const m = el.nextElementSibling;
      $('i', m).style.width = Math.min(100, (len / max) * 100) + '%';
      m.classList.toggle('largo', len > max);
      m.classList.toggle('corto', len > 0 && len < min);
      $('span', m).textContent = `${len} caracteres · ideal ${min}–${max}`;
    };
    const actualizar = () => {
      const title = t.value.trim(), desc = d.value.trim(), url = u.value.trim() || 'https://tuweb.com/pagina/';
      $('#prev-title', sim).textContent = cortar(title || 'Escribe un título para ver la vista previa', 60);
      $('#prev-desc', sim).textContent = cortar(desc || 'Aquí aparecerá tu meta description.', 158);
      let dominio = url, ruta = '';
      try { const x = new URL(url.startsWith('http') ? url : 'https://' + url); dominio = x.hostname; ruta = x.pathname.split('/').filter(Boolean).join(' › '); } catch (e) {}
      $('#prev-dom', sim).textContent = dominio;
      $('#prev-ruta', sim).textContent = 'https://' + dominio + (ruta ? ' › ' + ruta : '');
      $('#prev-fav', sim).textContent = (dominio[0] || 'T').toUpperCase();
      medidor(t, title.length, 50, 60);
      medidor(d, desc.length, 120, 158);
      const c = [];
      const primeras = title.toLowerCase().split(/\s+/).slice(0, 4).join(' ');
      const kw = ($('#sim-kw', sim).value || '').trim().toLowerCase();
      if (kw) c.push(primeras.includes(kw.split(' ')[0]) ? ['ok', 'La palabra clave aparece al principio del título.'] : ['mal', 'Mueve la palabra clave a las primeras 3–4 palabras.']);
      if (kw && desc) c.push(desc.toLowerCase().includes(kw) ? ['ok', 'La descripción incluye la palabra clave (Google la resalta en negrita).'] : ['mal', 'Incluye la palabra clave en la descripción.']);
      if (/[➤✓✔★|]\S|\S[➤✓✔★|]/.test(title)) c.push(['mal', 'Deja un espacio entre los símbolos y las palabras.']);
      if (/\b(4|cuatro)\b/i.test(title)) c.push(['', 'Tip: en titulares suelen funcionar mejor números como 3, 5, 7 o 10.']);
      if (/\d/.test(title) && !/\b(4|cuatro)\b/i.test(title)) c.push(['ok', 'Usa un número: suele mejorar el clic.']);
      if (title && title === title.toUpperCase() && title.length > 8) c.push(['mal', 'Todo en mayúsculas parece spam: usa solo una palabra destacada.']);
      if (desc && !/(descubre|mira|compara|aprende|elige|encuentra|consulta|lee|pide|reserva|ver|conoce)/i.test(desc)) c.push(['', 'Añade un llamado a la acción en la descripción (descubre, compara, pide…).']);
      if (title.length > 60) c.push(['mal', 'El título es largo: Google lo cortará con “…”.']);
      $('#sim-consejos', sim).innerHTML = c.map(([cl, txt]) => `<li class="${cl}">${txt}</li>`).join('');
    };
    [t, d, u, $('#sim-kw', sim)].forEach((el) => el.addEventListener('input', actualizar));
    actualizar();
  }

  // Calculadora de ingresos
  const calc = $('#calculadora');
  if (calc) {
    const v = (id) => parseFloat($('#' + id, calc).value) || 0;
    const fmt = (n) => n.toLocaleString('es', { maximumFractionDigits: 0 });
    const run = () => {
      const visitas = v('c-visitas');
      const afil = visitas * (v('c-ctr') / 100) * (v('c-conv') / 100) * v('c-comision');
      const display = (visitas / 1000) * v('c-rpm');
      $('#o-afil', calc).textContent = 'US$ ' + fmt(afil);
      $('#o-display', calc).textContent = 'US$ ' + fmt(display);
      $('#o-total', calc).textContent = 'US$ ' + fmt(afil + display);
    };
    $$('input', calc).forEach((i) => i.addEventListener('input', run));
    run();
  }

  // Checklist con progreso guardado en el navegador
  const lista = $('#checklist');
  if (lista) {
    const cajas = $$('input[type="checkbox"]', lista);
    const estado = JSON.parse(leer('checklist-seo') || '{}');
    const pintar = () => {
      const hechos = cajas.filter((c) => c.checked).length;
      $('#prog-barra').style.width = (hechos / cajas.length) * 100 + '%';
      $('#prog-txt').textContent = `${hechos} de ${cajas.length} puntos listos`;
    };
    cajas.forEach((c, i) => {
      c.id = c.id || 'chk-' + i;
      c.checked = !!estado[c.id];
      c.addEventListener('change', () => { estado[c.id] = c.checked; guardar('checklist-seo', JSON.stringify(estado)); pintar(); });
    });
    $('#prog-reset')?.addEventListener('click', () => { cajas.forEach((c) => { c.checked = false; estado[c.id] = false; }); guardar('checklist-seo', '{}'); pintar(); });
    $('#prog-print')?.addEventListener('click', () => window.print());
    pintar();
  }

  // Glosario con buscador
  const buscar = $('#buscar-glosario');
  if (buscar) {
    const terminos = $$('.glosario dt');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    buscar.addEventListener('input', () => {
      const q = norm(buscar.value.trim());
      let vis = 0;
      terminos.forEach((dt) => {
        const dd = dt.nextElementSibling;
        const ok = !q || norm(dt.textContent + ' ' + dd.textContent).includes(q);
        dt.hidden = dd.hidden = !ok;
        if (ok) vis++;
      });
      $('.sin-resultados').style.display = vis ? 'none' : 'block';
    });
  }
})();
