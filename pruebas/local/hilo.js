// PostgreSQL (PGlite) en un hilo aparte: así las pruebas le preguntan y esperan la respuesta sin más.
const { workerData: { puerto, aviso } } = require("node:worker_threads"), { PGlite } = require("@electric-sql/pglite"), db = new PGlite();
puerto.on("message", async q => { let r; try { const R = await db.exec(q); r = { filas: R.map(x => x.rows).filter(x => x.length).at(-1) || [] }; } catch (e) { await db.exec("rollback").catch(() => { }); r = { error: e.message, code: e.code }; } puerto.postMessage(r); Atomics.store(aviso, 0, 1); Atomics.notify(aviso, 0); });
