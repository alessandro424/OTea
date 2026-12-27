// Da a la aplicación el mismo almacén que usa como artifact de Claude, pero guardado en Supabase y separado por empresa.
(() => {
  const N = window.NUBE, sb = N.sb, C = {}, oye = new Set(); let emp, listo = false, fallo = false;
  const dup = x => JSON.parse(JSON.stringify(x)), malo = e => Object.assign(new Error(e.message || "error"), { code: /42501|PGRST116|403/.test((e.code || "") + (e.status || "")) ? "invalid_argument" : "unavailable" });
  const foto = o => o.id ? { id: o.id, exists: !!(C[o.col] && C[o.col][o.id]), data: () => dup(C[o.col][o.id]), metadata: { fromCache: false } } : { docs: Object.entries(C[o.col] || {}).map(([id, d]) => ({ id, exists: true, data: () => dup(d) })), metadata: { fromCache: false } };
  const avisa = (o, siempre) => { const s = JSON.stringify(o.id ? C[o.col]?.[o.id] ?? null : C[o.col] || {}); if (siempre || s !== o.ult) { o.ult = s; try { o.cb(foto(o)); } catch (e) { console.error(e); } } };
  // Todo lo que pinta el pipeline cuenta con un título y con listas de verdad.
  const sano = s => { s = { ...s, t: s.t || "Contrato sin título", o: s.o || "" }; for (const k of ["tareas", "req", "coment", "hist"]) if (k in s && !Array.isArray(s[k])) s[k] = []; return s; };
  let enc = 0, ver = 0;
  // Los documentos de cada oferta, el material de la empresa y los pliegos subidos pesan mucho: se piden solo al abrirlos.
  // Hasta la primera respuesta se insiste cada pocos segundos: una petición colgada no puede dejar el pipeline sin abrir.
  const pide = () => Promise.race([sb.from("docs").select("col,id,data").eq("empresa_id", emp.id).not("id", "like", "oferta:%").not("id", "like", "material:%").not("id", "like", "pliego:%").limit(5000), new Promise(r => setTimeout(r, 12000, { error: { message: "sin respuesta" } }))]).catch(error => ({ error }));
  async function trae() { if (!emp || enc) return; const v = ver; const { data, error } = await pide();
    if (error) { if (!listo) { setTimeout(trae, 4000); fallo = true; oye.forEach(o => o.err && o.err(malo(error))); } return; } if (enc || v !== ver) return;
    for (const k in C) delete C[k]; data.forEach(d => (C[d.col] ??= {})[d.id] = d.col === "seguimiento" ? sano(window.PIPE.migra(d.data)) : d.data); const p = !listo; listo = true; oye.forEach(o => avisa(o, p)); }
  const escribe = async (f, col, id, nuevo) => { enc++; ver++; try { const { error, data } = await f(); if (error) throw malo(error); if (nuevo === undefined) { if (C[col]) delete C[col][id]; } else (C[col] ??= {})[id] = dup(data ?? nuevo); } finally { enc--; } oye.forEach(o => o.col === col && avisa(o)); };
  const sus = o => { oye.add(o); if (listo) avisa(o, true); else if (fallo && o.err) o.err(new Error("sin conexión")); return () => oye.delete(o); };
  const doc = (col, id) => ({ id, onSnapshot: (cb, err) => sus({ col, id, cb, err }),
    set: d => escribe(() => sb.from("docs").upsert({ empresa_id: emp.id, col, id, data: d }).then(r => ({ error: r.error })), col, id, d),
    update: d => escribe(() => sb.rpc("doc_mezcla", { p_col: col, p_id: id, p_parche: d }), col, id, d),
    delete: () => escribe(() => sb.from("docs").delete().match({ empresa_id: emp.id, col, id }), col, id) });
  const db = { doc: p => { const [c, i] = p.split("/"); return doc(c, i); }, collection: col => ({ doc: id => doc(col, id || crypto.randomUUID()), onSnapshot: (cb, err) => sus({ col, cb, err }) }) };
  const downloads = { save: async ({ filename, data }) => { const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } };
  setInterval(() => { if (!document.hidden) trae(); }, 45000); addEventListener("focus", trae);
  window.claude = { use: async n => { if (n === "downloads") return downloads; if (n !== "db") return null; for (let k = 0; ; k++) try { emp = await N.entra(); break; } catch (e) { if (k > 4) throw e; await new Promise(r => setTimeout(r, 1500 * (k + 1))); } setTimeout(trae); return db; } };
})();
