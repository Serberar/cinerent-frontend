/* global URL, console */
// Genera los carteles de la demo (SVG en data URI) y los guarda en src/demo/catalog.json.
// Uso: node scripts/posters.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const FILE = new URL('../src/demo/catalog.json', import.meta.url)
const W = 400
const H = 600

const esc = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')

// Cada película tiene su paleta y su motivo, para que el catálogo se distinga de un vistazo
const ART = {
  Nebulosa: {
    bg: ['#05061a', '#2a1060', '#7b2ff7'],
    ink: '#f3eaff',
    art: `<circle cx="200" cy="230" r="150" fill="url(#glow)"/>
      ${Array.from({ length: 5 }, (_, i) => `<ellipse cx="200" cy="230" rx="${170 - i * 28}" ry="${44 - i * 7}" fill="none" stroke="#c9b6ff" stroke-opacity="${0.5 - i * 0.08}" stroke-width="1.4" transform="rotate(-18 200 230)"/>`).join('')}
      <circle cx="200" cy="230" r="46" fill="#f3eaff"/>
      ${Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % W}" cy="${(i * 53) % 420}" r="${(i % 3) * 0.6 + 0.6}" fill="#fff" fill-opacity="${0.3 + (i % 4) * 0.15}"/>`).join('')}`,
  },
  'Faro norte': {
    bg: ['#0b1d2e', '#123a52', '#e8a35a'],
    ink: '#fff4e3',
    art: `<path d="M200 90 L330 330 L70 330Z" fill="#ffd89a" fill-opacity=".14"/>
      <rect x="186" y="150" width="28" height="200" fill="#fff4e3"/>
      <rect x="186" y="190" width="28" height="18" fill="#c8553d"/><rect x="186" y="250" width="28" height="18" fill="#c8553d"/>
      <rect x="180" y="128" width="40" height="24" rx="3" fill="#ffd89a"/>
      <path d="M0 350 Q100 330 200 350 T400 350 V600 H0Z" fill="#081521"/>
      <path d="M0 380 Q100 362 200 380 T400 380" fill="none" stroke="#e8a35a" stroke-opacity=".4"/>`,
  },
  Cordillera: {
    bg: ['#2b1608', '#a0461a', '#f2b45a'],
    ink: '#fff1dc',
    art: `<circle cx="280" cy="170" r="64" fill="#ffe3a8"/>
      <path d="M0 360 L90 220 L150 300 L240 160 L330 290 L400 230 V600 H0Z" fill="#6e2a10"/>
      <path d="M0 410 L120 290 L210 380 L300 270 L400 360 V600 H0Z" fill="#3d1707"/>
      <path d="M240 160 L262 196 L246 190 L232 204 L222 190Z" fill="#fff1dc" fill-opacity=".85"/>`,
  },
  'Órbita 9': {
    bg: ['#020a0f', '#06343a', '#14b8a6'],
    ink: '#e6fffb',
    art: `<circle cx="200" cy="250" r="120" fill="none" stroke="#5eead4" stroke-opacity=".5" stroke-dasharray="4 8"/>
      <circle cx="200" cy="250" r="78" fill="#0d4f52"/>
      <circle cx="200" cy="250" r="78" fill="none" stroke="#5eead4" stroke-width="2"/>
      <circle cx="315" cy="215" r="10" fill="#e6fffb"/>
      <text x="200" y="272" font-family="Helvetica,Arial,sans-serif" font-weight="700" font-size="64" fill="#5eead4" text-anchor="middle">9</text>`,
  },
  Invierno: {
    bg: ['#dfe9f3', '#9fb7cf', '#3d5a80'],
    ink: '#0d1b2a',
    art: `${Array.from({ length: 60 }, (_, i) => `<circle cx="${(i * 71) % W}" cy="${(i * 37) % 440}" r="${(i % 3) + 1.2}" fill="#fff" fill-opacity=".8"/>`).join('')}
      <path d="M0 380 Q200 320 400 380 V600 H0Z" fill="#f4f8fb"/>
      <path d="M120 380 l14 -60 l14 60Z M260 372 l18 -78 l18 78Z" fill="#1b3a5c"/>`,
  },
  'Marea alta': {
    bg: ['#031a24', '#045b74', '#2ec4d6'],
    ink: '#eafcff',
    art: `${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${250 + i * 34} Q50 ${230 + i * 34} 100 ${250 + i * 34} T200 ${250 + i * 34} T300 ${250 + i * 34} T400 ${250 + i * 34}" fill="none" stroke="#bff6ff" stroke-opacity="${0.75 - i * 0.1}" stroke-width="3"/>`).join('')}
      <path d="M150 210 L250 210 L230 238 L170 238Z" fill="#eafcff"/><path d="M200 150 L200 210 L240 210Z" fill="#eafcff" fill-opacity=".8"/>`,
  },
  'Señal débil': {
    bg: ['#120307', '#4a0d1c', '#e11d48'],
    ink: '#ffe4ea',
    art: `${[40, 80, 120, 160].map((r, i) => `<path d="M${200 - r} ${300 - r * 0.2} A${r} ${r} 0 0 1 ${200 + r} ${300 - r * 0.2}" fill="none" stroke="#ff8fa8" stroke-width="5" stroke-linecap="round" stroke-opacity="${0.9 - i * 0.22}"/>`).join('')}
      <circle cx="200" cy="300" r="10" fill="#ffe4ea"/>
      <rect x="196" y="300" width="8" height="110" fill="#ffe4ea" fill-opacity=".7"/>`,
  },
  'El mapa': {
    bg: ['#1c1405', '#5b4410', '#d4a23a'],
    ink: '#fff6dc',
    art: `<path d="M80 130 L170 110 L240 140 L320 115 L330 400 L240 425 L170 395 L80 420Z" fill="#f2dfae"/>
      <path d="M170 110 L170 395 M240 140 L240 425" stroke="#c9a85c" stroke-width="2"/>
      <path d="M110 360 C140 300 190 330 200 270 S260 210 290 170" fill="none" stroke="#a5361b" stroke-width="3" stroke-dasharray="7 7"/>
      <path d="M280 160 l20 20 M300 160 l-20 20" stroke="#a5361b" stroke-width="4" stroke-linecap="round"/>`,
  },
}

function poster(movie) {
  const art = ART[movie.movieTitle]
  if (!art) throw new Error(`Sin cartel para ${movie.movieTitle}`)
  const [a, b, c] = art.bg
  const title = movie.movieTitle.toUpperCase()
  const size = title.length > 10 ? 34 : title.length > 7 ? 40 : 50
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>
      <radialGradient id="glow"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bg)"/>
    ${art.art}
    <rect width="${W}" height="${H}" fill="url(#fade)"/>
    <text x="200" y="52" font-family="Helvetica,Arial,sans-serif" font-size="12" letter-spacing="4" fill="${art.ink}" fill-opacity=".75" text-anchor="middle">UNA PELÍCULA DE ${esc(movie.director.toUpperCase())}</text>
    <text x="200" y="510" font-family="Georgia,'Times New Roman',serif" font-weight="700" font-size="${size}" letter-spacing="2" fill="#fff" text-anchor="middle">${esc(title)}</text>
    <text x="200" y="548" font-family="Helvetica,Arial,sans-serif" font-size="12" letter-spacing="5" fill="#fff" fill-opacity=".7" text-anchor="middle">${movie.year} · ${movie.runtime} MIN</text>
  </svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg.replace(/\s*\n\s*/g, ''))}`
}

const catalog = JSON.parse(readFileSync(FILE, 'utf8'))
for (const movie of catalog.movies) movie.posterUrl = poster(movie)
writeFileSync(FILE, `${JSON.stringify(catalog, null, 2)}\n`)
console.log(`${catalog.movies.length} carteles generados`)
