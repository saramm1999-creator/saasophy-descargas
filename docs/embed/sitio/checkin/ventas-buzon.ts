/* Venta por transferencia de los programas de SaaSophy (generado en productos/web/ventas; no editar a mano).
 *
 * /comprar#<programa>      → el cliente rellena sus datos de facturación y deja el pedido.
 * POST /api/compra          → guarda el pedido con su referencia.
 * El servicio de ventas del Mac de SaaSophy (con su token) recoge los pedidos, envía la proforma con el IBAN,
 * avisa a la CEO con un enlace de un solo uso para confirmar el cobro y, una vez confirmado, envía la licencia.
 * Aquí no hay IBAN ni licencias: solo pedidos.
 */
import express, { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import { pool } from "@workspace/db";
import { VENTAS_PAGINA } from "./ventas-pagina.generated";

/** Hash del token del servicio de ventas (el token vive solo en el Mac de SaaSophy). */
const TOKEN_SHA256 = "a0fa9fba034e2a348c3436a04fb7822d4d221d0ea640bcc7ddc921d3f6ba2dd7";
export const PRODUCTOS: Record<string, { nombre: string; base: number }> = {
  concesionario: { nombre: "SaaSophy Concesionario", base: 1490 },
  alojamientos: { nombre: "SaaSophy Alojamientos", base: 790 },
};
const IVA = 21;
let preparada: Promise<unknown> | null = null;

function tabla() {
  preparada ??= pool.query(`CREATE TABLE IF NOT EXISTS ventas_transferencia (
      referencia TEXT PRIMARY KEY, producto TEXT NOT NULL, empresa TEXT NOT NULL, nif TEXT NOT NULL, direccion TEXT NOT NULL,
      email TEXT NOT NULL, telefono TEXT NOT NULL DEFAULT '', base NUMERIC NOT NULL, iva NUMERIC NOT NULL, total NUMERIC NOT NULL,
      estado TEXT NOT NULL DEFAULT 'nueva', clave_confirmar TEXT NOT NULL, creado TIMESTAMPTZ NOT NULL DEFAULT now(), actualizado TIMESTAMPTZ NOT NULL DEFAULT now())`)
    .catch((e) => { preparada = null; throw e; });
  return preparada;
}

const limpio = (v: unknown, max: number) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
const esServicio = (req: express.Request) => {
  const t = String(req.header("authorization") ?? "").replace(/^Bearer\s+/i, "");
  return t.length > 20 && createHash("sha256").update(t).digest("hex") === TOKEN_SHA256;
};
const r2 = (n: number) => Math.round(n * 100) / 100;

export function ventasRouter(): Router {
  const r = Router();
  const json = express.json({ limit: "32kb" });

  r.get("/comprar", (_req, res) => {
    res.set("Cache-Control", "no-store").set("X-Robots-Tag", "noindex").type("html").send(VENTAS_PAGINA);
  });

  // El cliente deja su pedido.
  r.post("/api/compra", json, async (req, res) => {
    try {
      const b = req.body ?? {};
      const producto = limpio(b.producto, 40);
      const p = PRODUCTOS[producto];
      const empresa = limpio(b.empresa, 150), nif = limpio(b.nif, 20).toUpperCase().replace(/[\s.-]/g, ""), direccion = limpio(b.direccion, 250);
      const email = limpio(b.email, 200).toLowerCase(), telefono = limpio(b.telefono, 30);
      if (!p) { res.status(400).json({ error: "Programa no válido." }); return; }
      if (limpio(b.web, 100)) { res.json({ ok: true, referencia: "SSY-OK" }); return; } // trampa para bots
      if (empresa.length < 2 || nif.length < 5 || direccion.length < 5 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
        { res.status(400).json({ error: "Revisa los datos: empresa, NIF, dirección y email son obligatorios." }); return; }
      }
      if (b.acepto !== true) { res.status(400).json({ error: "Acepta las condiciones para continuar." }); return; }
      await tabla();
      const recientes = await pool.query("SELECT COUNT(*)::int AS n FROM ventas_transferencia WHERE email = $1 AND creado > now() - interval '1 day'", [email]);
      if (recientes.rows[0].n >= 5) { res.status(429).json({ error: "Ya has hecho varios pedidos hoy. Escríbenos a hola@saasophy.online." }); return; }
      const referencia = `SSY-${producto.slice(0, 4).toUpperCase()}-${randomBytes(3).toString("hex").toUpperCase()}`;
      const base = p.base, iva = r2(base * IVA / 100), total = r2(base + iva);
      await pool.query(
        "INSERT INTO ventas_transferencia (referencia, producto, empresa, nif, direccion, email, telefono, base, iva, total, clave_confirmar) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        [referencia, producto, empresa, nif, direccion, email, telefono, base, iva, total, randomBytes(24).toString("hex")],
      );
      res.json({ ok: true, referencia, total, producto: p.nombre });
    } catch {
      res.status(500).json({ error: "No se ha podido registrar el pedido. Inténtalo de nuevo o escríbenos a hola@saasophy.online." });
    }
  });

  // La CEO confirma que la transferencia ha llegado (enlace de un solo uso que solo recibe ella).
  r.get("/api/compra/confirmar", async (req, res) => {
    const pagina = (t: string) => res.type("html").send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SaaSophy · Ventas</title><body style="font-family:system-ui;max-width:520px;margin:60px auto;padding:0 18px;line-height:1.5">${t}</body>`);
    try {
      await tabla();
      const ref = limpio(req.query.r, 40), clave = limpio(req.query.k, 80);
      const q = await pool.query("SELECT * FROM ventas_transferencia WHERE referencia = $1", [ref]);
      const v = q.rows[0];
      if (!v || clave.length < 20 || v.clave_confirmar !== clave) { pagina("<h2>Enlace no válido</h2>"); return; }
      if (v.estado === "nueva" || v.estado === "proforma") {
        await pool.query("UPDATE ventas_transferencia SET estado = 'pagada', actualizado = now() WHERE referencia = $1", [ref]);
        { pagina(`<h2>✅ Cobro confirmado</h2><p>Pedido <b>${ref}</b> · ${v.empresa} · ${v.total} €.</p><p>En unos minutos tu Mac emite la licencia y se la envía al cliente con el enlace de descarga. Te llegará un aviso cuando salga.</p>`); return; }
      }
      { pagina(`<h2>Pedido ${ref}</h2><p>Estado: <b>${v.estado}</b>. No hace falta hacer nada más.</p>`); return; }
    } catch {
      { pagina("<h2>No se ha podido confirmar ahora</h2><p>Vuelve a abrir el enlace en un momento.</p>"); return; }
    }
  });

  // Servicio de ventas del Mac: lista de pedidos por atender y cambio de estado.
  r.get("/api/compras-servicio", async (req, res) => {
    if (!esServicio(req)) { res.status(401).json({ error: "no" }); return; }
    await tabla();
    const q = await pool.query("SELECT * FROM ventas_transferencia WHERE estado IN ('nueva','pagada') ORDER BY creado LIMIT 50");
    res.json({ pedidos: q.rows });
  });
  r.post("/api/compras-servicio/estado", json, async (req, res) => {
    if (!esServicio(req)) { res.status(401).json({ error: "no" }); return; }
    const ref = limpio(req.body?.referencia, 40), estado = limpio(req.body?.estado, 20);
    if (!["proforma", "entregada", "anulada"].includes(estado)) { res.status(400).json({ error: "estado" }); return; }
    await tabla();
    await pool.query("UPDATE ventas_transferencia SET estado = $2, actualizado = now() WHERE referencia = $1", [ref, estado]);
    res.json({ ok: true });
  });
  return r;
}
