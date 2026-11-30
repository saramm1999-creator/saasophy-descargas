/* Páginas SEO de SaaSophy (generado en productos/web/seo; no editar a mano).
 *
 * /programas/<slug>, /articulos y /articulos/<slug> y /sitemap-programas.xml se sirven desde GitHub Pages
 * (saasophy-descargas/docs/seo), con una copia en memoria de 1 hora. Así cada artículo nuevo que publica la máquina
 * semanal aparece aquí solo, sin volver a publicar en Replit. Si GitHub no responde, se sirve la última copia buena.
 * /robots.txt añade el sitemap de estas páginas al de siempre.
 */
import { Router, type Request, type Response, type NextFunction } from "express";

const BASE = "https://saramm1999-creator.github.io/saasophy-descargas/seo";
const CACHE_MS = 3_600_000;
const SLUG = /^[a-z0-9-]{2,90}$/;
const ROBOTS = "# Public search only. Authentication remains the privacy boundary.\nUser-agent: *\nUser-agent: Googlebot\nUser-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: Claude-SearchBot\nUser-agent: Claude-User\nAllow: /\nDisallow: /app\nDisallow: /admin\nDisallow: /onboarding\nDisallow: /login\nDisallow: /signup\nDisallow: /registro\nDisallow: /inscripcion\nDisallow: /api\nAllow: /api/public/blog\nDisallow: /demo/\n\n# Training preferences are independent of search access.\nUser-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: Google-Extended\nDisallow: /\n\nSitemap: https://saasophy.online/sitemap.xml\nSitemap: https://saasophy.online/sitemap-programas.xml\n";
const cache = new Map<string, { hasta: number; valor: string | null }>();

async function leer(ruta: string): Promise<string | null> {
  const c = cache.get(ruta);
  if (c && Date.now() < c.hasta) return c.valor;
  try {
    const r = await fetch(`${BASE}/${ruta}`, { signal: AbortSignal.timeout(6000), redirect: "error", credentials: "omit" });
    if (r.ok) {
      const valor = await r.text();
      cache.set(ruta, { hasta: Date.now() + CACHE_MS, valor });
      return valor;
    }
    if (r.status === 404) {
      cache.set(ruta, { hasta: Date.now() + 10 * 60_000, valor: null });
      return null;
    }
  } catch {
    /* GitHub no responde: se usa la última copia buena */
  }
  if (c) cache.set(ruta, { hasta: Date.now() + 5 * 60_000, valor: c.valor });
  return c?.valor ?? null;
}

function servir(ruta: (req: Request) => string | null, tipo: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const r = ruta(req);
    if (!r) return next();
    const valor = await leer(r);
    if (valor === null) return next();
    res.set("Cache-Control", "public, max-age=600").type(tipo).send(valor);
  };
}

export function seoRouter(): Router {
  const r = Router();
  r.get("/programas/:slug", servir((req) => (SLUG.test(String(req.params.slug)) ? `programas/${req.params.slug}.html` : null), "html"));
  r.get("/articulos", servir(() => "articulos.html", "html"));
  r.get("/articulos/:slug", servir((req) => (SLUG.test(String(req.params.slug)) ? `articulos/${req.params.slug}.html` : null), "html"));
  r.get("/sitemap-programas.xml", servir(() => "sitemap.xml", "application/xml"));
  r.get("/robots.txt", (_req, res) => { res.set("Cache-Control", "public, max-age=3600").type("text/plain").send(ROBOTS); });
  return r;
}
