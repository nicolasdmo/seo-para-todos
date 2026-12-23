# SEO para todos

Guía práctica de SEO en español para un público amplio: 12 lecciones cortas con ejemplos, casos de uso y herramientas interactivas.

## Contenido

| # | Lección | Incluye |
|---|---|---|
| 1 | Intención de búsqueda | La técnica del espejo (copiar el formato del Top 10) y un mini-quiz |
| 2 | Palabras clave | Herramientas gratuitas, escala de competencia 1-2-3, hoja de ejemplo |
| 3 | Elegir tema y validar | Criterios, ideas para encontrar nichos, etapas de crecimiento |
| 4 | Dominio, hosting y WordPress | Revisión del historial del dominio y ajustes exactos del plugin SEO |
| 5 | Arquitectura y enlazado interno | Silos, bloques por atributos, URLs planas, reglas de enlazado |
| 6 | Redacción y contenido | Cero relleno, fórmulas de inicio, E-E-A-T, plantillas por tipo de página |
| 7 | Títulos que consiguen clics | 5 fórmulas y un **simulador de resultado de Google** |
| 8 | SEO técnico | noindex, robots.txt, canonical, Core Web Vitals, datos estructurados |
| 9 | Enlaces y reputación | Link building legítimo y prácticas que hoy penalizan |
| 10 | Ganar dinero con tu web | Afiliados, AdSense y una **calculadora de ingresos** |
| 11 | Medir y mejorar | Search Console, la escalera de 5 peldaños y la tabla de canibalizaciones |
| 12 | SEO en la era de la IA | AI Overviews, buscadores con IA y uso responsable de la IA |

Además: una **checklist interactiva** de 40 puntos (guarda el progreso en el navegador) y un **glosario** con buscador.

Cada lección termina con lo que harían tres personajes ficticios: una veterinaria de barrio (negocio local), un blog de afiliados de cafeteras y una tienda online de velas.

## Cómo funciona

Es un sitio estático sin dependencias.

```
src/pages/    contenido de cada página (HTML con un bloque de metadatos al principio)
src/assets/   estilos, JavaScript, favicon e imagen para redes sociales
build.mjs     arma el sitio completo en /docs (menú, índice de cada página, sitemap, robots.txt, JSON-LD)
docs/         el sitio generado, listo para GitHub Pages
```

Para regenerar el sitio después de editar algo en `src/`:

```bash
node build.mjs
```

La URL pública se configura en `site.config.json` (`baseUrl`) o con la variable `BASE_URL`. El build avisa si algún title supera los 60 caracteres o alguna descripción los 158.

Para verlo en local:

```bash
python -m http.server 8799 --directory docs
```

## Publicar con GitHub Pages

En el repositorio: **Settings → Pages → Build and deployment → Deploy from a branch**, rama `main`, carpeta `/docs`.

## Aviso

Contenido educativo. Las reglas de Google cambian: consulta siempre la [documentación oficial de Google Search Central](https://developers.google.com/search/docs?hl=es).
