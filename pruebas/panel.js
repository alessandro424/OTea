// La distribución de Adjudio (web/distribucion.js, web/panel.js): recoloca el menú y el inicio sin perder apartados, enlaces ni funciones.
const { test } = require("node:test"), A = require("node:assert"), fs = require("fs"), path = require("path"), { spawnSync } = require("node:child_process"), web = path.join(__dirname, "../web"), lee = f => fs.readFileSync(path.join(web, f), "utf8");
const hay = fs.existsSync(path.join(web, "node_modules")), salta = { skip: !hay };
if (hay && !fs.existsSync(path.join(web, "dist/app/panel.js"))) spawnSync(process.execPath, [path.join(web, "construye.js")]);
const VISTAS = ["hoy", "radar", "ofertas", "mapa", "seguimiento", "vencimientos", "competencia", "alertas", "criterios", "mcp", "conexiones"], app = () => lee("dist/app/index.html"), nav = s => /<nav aria-label="Secciones"[\s\S]*?<\/nav>/.exec(s)[0];

test("todos los apartados siguen existiendo con su dirección de siempre y se llega a ellos desde el menú", salta, () => {
  const s = app(), n = nav(s); for (const v of VISTAS) { A.match(s, new RegExp(`<section id="v-${v}" hidden>`), v); if (v !== "alertas") A.ok(n.includes(`href="#${v}"`), "menú: " + v); }
  A.ok(n.includes('href="#documentos"') && n.includes('href="/cuenta/"')); A.match(s, /v0 = vx === "documentos" \? "seguimiento" : vx/); A.match(s, /#\(seguimiento\|ofertas\|documentos\)/);
  A.match(s, /sub === "oferta"\) return location\.replace\("#ofertas\//);
  // En el móvil solo caben cinco: el resto va en «Más», también el mercado.
  A.equal((n.match(/class="ni"/g) || []).length, 5); const mas = n.slice(n.indexOf("ngr nem")); for (const v of ["competencia", "vencimientos", "mapa", "criterios", "documentos", "conexiones", "mcp"]) A.ok(mas.includes(`href="#${v}"`), "Más: " + v);
});
test("lo que busca el código de la aplicación en la página está una sola vez", salta, () => {
  const s = app(), id = x => s.split(`id="${x}"`).length - 1; for (const x of ["h-tit", "h-yo", "h-gente", "h-dn", "h-des", "h-dec", "h-cam", "h-age", "h-ren", "h-prm", "h-cif", "h-of", "h-equ", "h-ia", "h-mas", "nube", "nv-n", "nv-t", "nv-o", "cx-n", "gfa", "busca", "q", "fil", "fils", "f-lin", "tabs", "sg-h", "contenido"]) A.equal(id(x), 1, x);
  for (const m of lee("panel.js").matchAll(/\$\("([\w-]+)"\)/g)) A.ok(id(m[1]) === 1 || m[1] === "bia", "panel.js busca " + m[1]);
});
test("los nombres nuevos llegan a los textos y no queda ninguno de los de antes", salta, () => {
  const T = [["index.html", app()], ...["pipeline.js", "guia.js", "oferta.js", "primeros.js", "rival.js", "buscador.js", "panel.js"].map(f => [f, lee(f)])];
  for (const [f, s] of T) { const t = s.replace(/^\s*\/\/.*$/gm, "").replace(/\/app\/[\w.]+/g, ""); A.doesNotMatch(t, /\b(tu|vuestro|nuestro|del|el|al) pipeline\b|\b(en|de) (Pipeline|Oportunidades|Renovaciones|Criterios|MCP)\b|«(Pipeline|Oportunidades|Mi cuenta|Por decidir|Te toca)»|Mi cuenta/, f); }
});
test("se puede deshacer al quitar una tarea o un requisito", () => {
  const p = lee("pipeline.js"); A.match(p, /if \(d\.tx\) return suelta\("tareas", d\.tx\); if \(d\.rx\) return suelta\("req", d\.rx\); if \(d\.ido\) return vuelve\(\);/); A.match(p, /queIdo\("tareas"\)/); A.match(p, /queIdo\("req"\)/); A.equal(p.split("const suelta =").length, 2);
});
test("«Sin decidir» enseña los mismos contratos que cuenta el inicio", salta, () => { const s = app(); A.match(s, /SD = new Set\(porDecidir\(\)\.map/); A.match(s, /\["dec", "Sin decidir"\]/); A.match(s, /tab === "dec" \? SD\.has\(l\)/); A.match(lee("panel.js"), /A\.decidir\(\)/); });
test("la hoja del panel no cambia lo que pintan las demás", () => {
  const sueltas = f => new Set([...lee(f).replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g)].flatMap(([, s]) => s.split(",")).map(x => /^\s*\.([\w-]+)(:[\w-]+)?\s*$/.exec(x)?.[1]).filter(Boolean)), P = sueltas("panel.css"); A.ok(P.size > 5);
  for (const f of ["pipeline.css", "rival.css", "alta.css"]) A.deepEqual([...sueltas(f)].filter(x => P.has(x)), [], f);
});
test("la versión interna no pasa por la distribución de Adjudio", () => {
  const s = fs.readFileSync(path.join(web, "../app/index.html"), "utf8"); A.doesNotMatch(s, /PANEL|panel\.(js|css)|id="h-cif"/); for (const v of ["hoy", "radar", "seguimiento", "mapa", "vencimientos", "competencia", "criterios", "mcp"]) A.ok(nav(s).includes(`href="#${v}"`), v);
});
test("el botón que guarda un contrato dice «Me interesa» en los tres sitios y nada suena a presentar la oferta", salta, () => {
  const s = app(); for (const b of ['data-estado="Nuevo">Me interesa<', 'data-dec="Nuevo" data-id="${esc(l.id)}">Me interesa<', 'data-vig="${esc(x.id)}">Me interesa<']) A.equal(s.split(b).length, 2, b);
  for (const [f, t] of [["index.html", s], ...["pipeline.js", "primeros.js", "conexiones.js", "panel.js", "guia.js"].map(f => [f, lee(f)])]) A.doesNotMatch(t, />Solicitar<|«Solicitar»|[Ss]olicítala|Solicita el|que solicit(as|es)|De solicitadas/, f);
});
