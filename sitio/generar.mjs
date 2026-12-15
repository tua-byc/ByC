// Arma las páginas de byc.cl a partir de sitio/paginas/*.html, agregando a cada una
// el <head>, el menú (sitio/partes/cabecera.html) y el footer (sitio/partes/pie.html).
//
//   npm run paginas
//
// Cada archivo de sitio/paginas/ parte con un comentario JSON con sus datos:
//   <!-- {"ruta": "servicios/index.html", "pagina": "servicios", "titulo": "...", "descripcion": "..."} -->
// Opcionales: "inicio": true (intro, video y estilos de la portada; datos de la organización),
//             "noindex": true (meta robots noindex y sin canonical, p. ej. la 404).
// Los comentarios <!-- interno: ... --> de sitio/paginas/ son notas de trabajo: no se copian a public/.
// No editar a mano los HTML de public/ que estas páginas generan: se sobrescriben.
//
// Sin scripts en línea ni recursos de terceros (la CSP de staticwebapp.config.json solo admite 'self'):
// las fuentes están en public/fonts/ y la intro de la portada la decide public/js/temprano.js.

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITIO = join(RAIZ, 'sitio');
const PUBLICO = join(RAIZ, 'public');
const MARCA = '<!-- generado por sitio/generar.mjs a partir de sitio/paginas/ -->';
const DOMINIO = 'https://byc.cl';
const NOMBRE_SITIO = 'B&C Servicios Financieros';

// Imagen para compartir en redes y mensajería (1200×630)
const OG_IMAGEN = `${DOMINIO}/img/og-byc-v1.jpg`;
const OG_IMAGEN_ALT = 'Logo de B&C Servicios Financieros sobre el mar';

// Datos de la organización para buscadores (solo en la portada); todos ya están publicados en el sitio
const ORGANIZACION = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'B&C Servicios Financieros',
    legalName: 'B&C Servicios Financieros S.A.',
    url: `${DOMINIO}/`,
    logo: `${DOMINIO}/img/Logo-oscuro.png`,
    foundingDate: '1986',
    address: {
        '@type': 'PostalAddress',
        streetAddress: 'Magdalena 181, Oficina 1301',
        addressLocality: 'Las Condes',
        addressRegion: 'Región Metropolitana',
        addressCountry: 'CL',
    },
    telephone: '+56224227700',
    email: 'contacto@byc.cl',
};

const cabecera = readFileSync(join(SITIO, 'partes', 'cabecera.html'), 'utf8');
const pie = readFileSync(join(SITIO, 'partes', 'pie.html'), 'utf8');

const escHtml = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// "servicios/index.html" -> https://byc.cl/servicios ; "index.html" -> https://byc.cl/
// (sin barra final, igual que los enlaces del menú)
const urlCanonica = (ruta) => `${DOMINIO}/${ruta.replace(/(^|\/)index\.html$/, '')}`;

// JSON dentro de <script>: se escapa "<" para que ningún texto pueda cerrar la etiqueta
const jsonLd = (obj) => JSON.stringify(obj, null, 2).replace(/</g, '\\u003c').replace(/^/gm, '    ');

function armar(datos, cuerpo) {
    const { ruta, pagina, titulo, descripcion, inicio, noindex } = datos;
    // Marca la pestaña de la página actual
    const menu = cabecera.replace(`data-pagina="${pagina}"`, `data-pagina="${pagina}" aria-current="page"`);
    const url = urlCanonica(ruta);
    const indexacion = noindex
        ? '\n    <meta name="robots" content="noindex">'
        : `\n    <link rel="canonical" href="${escHtml(url)}">`;
    const ogUrl = noindex ? '' : `\n    <meta property="og:url" content="${escHtml(url)}">`;
    const organizacion = inicio
        ? `\n    <script type="application/ld+json">\n${jsonLd(ORGANIZACION)}\n    </script>`
        : '';
    return `<!DOCTYPE html>
${MARCA}
<html lang="es" data-pagina="${escHtml(pagina)}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escHtml(titulo)}</title>
    <meta name="description" content="${escHtml(descripcion)}">${indexacion}
    <meta name="theme-color" content="#0a1628">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="${escHtml(NOMBRE_SITIO)}">
    <meta property="og:title" content="${escHtml(titulo)}">
    <meta property="og:description" content="${escHtml(descripcion)}">${ogUrl}
    <meta property="og:image" content="${OG_IMAGEN}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${escHtml(OG_IMAGEN_ALT)}">
    <meta property="og:locale" content="es_CL">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16.png">
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
    <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48.png">
    <link rel="apple-touch-icon" href="/apple-touch-icon.png">
    <link rel="manifest" href="/site.webmanifest">
    <link rel="preload" href="/fonts/inter-latin-v1.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="preload" href="/fonts/cormorant-garamond-500-latin-v1.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/css/fuentes.css">
    <link rel="stylesheet" href="/css/sitio.css">${inicio ? '\n    <link rel="stylesheet" href="/css/inicio.css">' : ''}
    <script src="/js/temprano.js"></script>${organizacion}
</head>
<body>
    <a class="saltar-contenido" href="#contenido">Saltar al contenido</a>

${menu}
    <main id="contenido" tabindex="-1">
${cuerpo.trim().replace(/^/gm, '    ')}
    </main>

${pie}
    <script src="/js/sitio.js"></script>${inicio ? '\n    <script src="/js/inicio.js"></script>' : ''}
</body>
</html>
`;
}

for (const archivo of readdirSync(join(SITIO, 'paginas')).filter((f) => f.endsWith('.html')).sort()) {
    const fuente = readFileSync(join(SITIO, 'paginas', archivo), 'utf8');
    const m = fuente.match(/^<!--\s*(\{[\s\S]*?\})\s*-->\n?/);
    if (!m) throw new Error(`${archivo}: falta el comentario JSON inicial`);
    const datos = JSON.parse(m[1]);
    const destino = join(PUBLICO, datos.ruta);
    mkdirSync(dirname(destino), { recursive: true });
    // Los comentarios que empiezan con "interno:" son notas de trabajo y no se publican
    const cuerpo = fuente.slice(m[0].length).replace(/^[ \t]*<!--\s*interno:[\s\S]*?-->[ \t]*\n?/gm, '');
    writeFileSync(destino, armar(datos, cuerpo));
    console.log(`✓ public/${datos.ruta}`);
}
