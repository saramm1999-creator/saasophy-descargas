// Crea en la base de datos de DESARROLLO de Replit las tablas del buzón de check-in y de las ventas (las mismas que crea
// el servidor al arrancar), para que al publicar Replit no proponga borrarlas en producción. Idempotente.
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/lib/db/package.json');
const pg = require('pg');
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
await pool.query(`CREATE TABLE IF NOT EXISTS checkin_buzon (
    id TEXT PRIMARY KEY, buzon TEXT NOT NULL, datos TEXT NOT NULL, creado TIMESTAMPTZ NOT NULL DEFAULT now());
  CREATE INDEX IF NOT EXISTS checkin_buzon_buzon ON checkin_buzon (buzon);
  CREATE TABLE IF NOT EXISTS ventas_transferencia (
    referencia TEXT PRIMARY KEY, producto TEXT NOT NULL, empresa TEXT NOT NULL, nif TEXT NOT NULL, direccion TEXT NOT NULL,
    email TEXT NOT NULL, telefono TEXT NOT NULL DEFAULT '', base NUMERIC NOT NULL, iva NUMERIC NOT NULL, total NUMERIC NOT NULL,
    estado TEXT NOT NULL DEFAULT 'nueva', clave_confirmar TEXT NOT NULL, creado TIMESTAMPTZ NOT NULL DEFAULT now(), actualizado TIMESTAMPTZ NOT NULL DEFAULT now());`);
const r = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_name IN ('checkin_buzon','ventas_transferencia') ORDER BY 1");
console.log('TABLAS-DEV', r.rows.map((x) => x.table_name).join(','));
await pool.end();
