// Monta en el servidor de saasophy.online las páginas SEO (idempotente). Se ejecuta en la raíz del proyecto de Replit:
// node /tmp/parche-seo.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const ruta = 'artifacts/api-server/src/app.ts';
let s = readFileSync(ruta, 'utf8');
const ancla = 'app.use(checkinRouter());';
if (!s.includes(ancla)) { console.log('ERROR: no encuentro el buzón de check-in para montar al lado'); process.exit(1); }
const imp = 'import { seoRouter } from "./lib/seo-paginas";';
const uso = 'app.use(seoRouter());';
if (!s.includes(imp)) s = s.replace('import { checkinRouter } from "./lib/checkin-buzon";', `import { checkinRouter } from "./lib/checkin-buzon";\n${imp}`);
if (!s.includes(uso)) s = s.replace(ancla, `${ancla}\n// Páginas SEO de los programas y artículos (servidas desde GitHub Pages, caché de 1 hora).\n${uso}`);
writeFileSync(ruta, s);
console.log('OK parche seo', s.includes(imp), s.includes(uso));
