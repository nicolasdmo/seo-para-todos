# SEO para todos

Guía práctica de SEO en español para un público amplio: 16 lecciones cortas con ejemplos y casos de uso, un plan de 90 días y un laboratorio con 11 herramientas interactivas que funcionan en el navegador.

**Sitio:** https://nicolasdmo.github.io/seo-para-todos/

## Contenido

| # | Lección | Incluye |
|---|---|---|
| 1 | Intención de búsqueda | La técnica del espejo y un juego para clasificar búsquedas |
| 2 | Palabras clave | Herramientas gratuitas, escala de competencia 1-2-3 y el dato de la cola larga |
| 3 | Elegir tema y validar | Criterios, ideas para encontrar nichos y etapas de crecimiento |
| 4 | Dominio, hosting y WordPress | Revisión del historial del dominio y ajustes exactos del plugin SEO |
| 5 | Arquitectura y enlazado interno | Silos, páginas transversales y un **laboratorio de enlaces** (PageRank en vivo) |
| 6 | Redacción y contenido | Cero relleno, E-E-A-T, plantillas y un **detector de relleno** |
| 7 | Títulos que consiguen clics | 5 fórmulas y un **simulador de resultados de Google** |
| 8 | SEO técnico | Árbol de decisión de indexación, Core Web Vitals en cámara lenta y **generador de JSON-LD** |
| 9 | Enlaces y reputación | Link building legítimo y prácticas que hoy penalizan |
| 10 | Ganar dinero con tu web | Afiliados, AdSense y una **calculadora de ingresos** a 12 meses |
| 11 | Medir y mejorar | **Buscador de oportunidades** con tus datos de Search Console y **asistente de canibalización** |
| 12 | SEO en la era de la IA | AI Overviews, buscadores con IA y uso responsable de la IA |
| 13 | SEO local | Ficha de Google Business Profile, reseñas y páginas locales |
| 14 | SEO para tiendas online | Categorías, fichas de producto, filtros y productos agotados |
| 15 | Auditoría SEO | Seis pasos, los errores más comunes y una matriz de prioridades |
| 16 | Actualizaciones y penalizaciones | Core updates, acciones manuales y **diagnóstico de una caída** |

Además:

- **Plan de 90 días** para un negocio local, un blog o una tienda, con tareas semana a semana.
- **Laboratorio** con las 11 herramientas en una sola página.
- **Checklist** de 40 puntos y **glosario** de 70 términos con buscador e índice alfabético.
- **Buscador** de toda la guía (<kbd>Ctrl</kbd> <kbd>K</kbd>) y progreso de lectura.

El progreso de las lecciones, las listas y las herramientas se guarda solo en el navegador de cada persona: el sitio no tiene servidor ni cuentas.

Cada lección muestra lo que harían tres personajes ficticios: una veterinaria de barrio (negocio local), un blog de afiliados de cafeteras y una tienda online de velas.

## Cómo funciona

Es un sitio estático sin dependencias: HTML, CSS y JavaScript (módulos ES) escritos a mano.

```
src/pages/          contenido de cada página (HTML con un bloque de metadatos al principio)
src/assets/         estilos, JavaScript, íconos e imágenes
src/assets/tools/   una herramienta interactiva por archivo, cargada solo donde se usa
src/assets/og/      imágenes para compartir en redes, una por página
build.mjs           arma el sitio en /docs: menú, índice, buscador, sitemap, robots.txt y JSON-LD
scripts/og.py       genera las imágenes para compartir (necesita Python con Pillow)
docs/               el sitio generado, listo para GitHub Pages
```

Para regenerar el sitio después de editar algo en `src/`:

```bash
node build.mjs
```

Si cambian los títulos de las páginas, regenera también las imágenes para compartir:

```bash
node build.mjs && python scripts/og.py && node build.mjs
```

La URL pública se configura en `site.config.json` (`baseUrl`) o con la variable `BASE_URL`. El build avisa si algún title supera los 60 caracteres o alguna descripción los 158.

Para verlo en local:

```bash
python -m http.server 8799 --directory docs
```

## Publicar con GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch**, rama `main`, carpeta `/docs`.

## Aviso

Contenido educativo. Los casos y los personajes son ficticios. Las reglas de Google cambian: consulta siempre la [documentación oficial de Google Search Central](https://developers.google.com/search/docs?hl=es).
