// Genera web/dist: landing, acceso, cuenta y la aplicación en versión neutra, sin nada propio de una empresa.
const fs = require("fs"), path = require("path"), D = path.join(__dirname, "dist"), A = path.join(__dirname, "..", "app");
const C = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
const lee = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const pon = (f, s) => { const p = path.join(D, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const cambia = (s, L, f) => { for (const [a, b] of L) { if (!s.includes(a)) throw new Error(f + ": ya no aparece «" + a.slice(0, 80) + "»"); s = s.split(a).join(b); } return s; };

const motor = () => cambia(lee(path.join(A, "motor.js")), [
  ["// Cada línea sale del offering publicado por Irontec y de sus contratos públicos ganados.", "// Líneas de una empresa tecnológica que vende a la Administración."],
  ['d: "IVOZ, iSBC, contact center ciudadano, telefonía IP, redes"', 'd: "Telefonía IP, centralitas, contact center, redes"'],
  ['d: "Proxmox, CPD, nube soberana e híbrida, Kubernetes, backup, soporte N3"', 'd: "Virtualización, CPD, nube, Kubernetes, copias de seguridad, soporte"'],
  ['d: "CiberSOC, adecuación ENS y NIS2, pentesting, SIEM con Wazuh"', 'd: "SOC, adecuación a ENS y NIS2, pentesting, SIEM"'],
  ['d: "IA conversacional, IA soberana, gobierno del dato, analítica, datos abiertos"', 'd: "IA conversacional, gobierno del dato, analítica, datos abiertos"'],
  ['n: "Ironsys"', 'n: "Seguridad electrónica"'], ['[["IVOZ"], ', "["],
  ["Irontec encaja aportando la plataforma, no el personal", "piden personal, no solo la plataforma"], ["fuera del catálogo de Irontec", "de otro fabricante"],
  ["Pide ENS: Irontec declara categoría Alta", "Pide ENS: comprueba tu categoría"], ["Pide ISO 27001: Irontec la declara", "Pide ISO 27001"], ["Pide ISO 20000-1: Irontec la declara", "Pide ISO 20000-1"],
  ["Pide ISO 9001: no aparece en la web de Irontec, confirmar", "Pide ISO 9001"], ["Pide ISO 14001: no aparece en la web de Irontec, confirmar", "Pide ISO 14001"],
  ["dentro del rango de contratos ganados", "dentro de tu rango"], ["por encima de lo ganado hasta ahora en un solo contrato", "por encima de lo que haces en solitario"], ["Madrid, cubierto por la delegación", "Madrid"],
  ["son del ámbito de Irontec", "son del mismo ámbito"], [" || /irontec/i.test(p[1])", ""], ["norte: true", "norte: false"]
], "motor.js");

const cab = C.marca[0] + "<b>" + C.marca[1] + "</b>";
const app = () => { let s = lee(path.join(A, "index.html"));
  s = s.replace(/<meta name="claude:search"[^>]*>\n/, '<meta name="robots" content="noindex">\n').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '<link rel="stylesheet" href="/letra.css"><link rel="icon" href="/marca.svg">');
  s = s.replace(/<a href="#alertas"[^>]*>Alertas<\/a>/, "").replace(/<a href="#mcp"[^>]*>MCP<\/a>/, "").replace(/<section id="v-mcp" hidden>[\s\S]*?<\/section>\n\n(?=<section id="v-criterios")/, '<section id="v-mcp" hidden></section>\n\n').replace(/const PERFIL = `[^`]*`;/, 'const PERFIL = "";').replace(/const TAREAS = \{\n[\s\S]*?\n(?=function rico)/, "const TAREAS = {};\n");
  return cambia(s, [
    ["-//iLicitacion Go//ES", "-//" + C.nombre + "//ES"], ["i<b>licitación</b> go", cab], ["iLicitación Go", C.nombre],
    ['<button class="b" id="act-b" hidden>Actualizar ahora</button>', '<button id="act-b" style="display:none" hidden></button><a class="b" style="text-decoration:none" href="/cuenta/">Mi cuenta</a>'],
    ["Contratos adjudicados del ámbito de Irontec cuyo plazo", "Contratos adjudicados cuyo plazo"], ['<option value="mio">Contratos de Irontec</option>', ""],
    ["Quién gana contratos parecidos a los de Irontec.", "Quién gana contratos de tu ámbito."],
    ["según lo que vende Irontec", "según lo que vende tu empresa"], [" Para traer anuncios nuevos está «Actualizar ahora».", ""],
    ["<li>ENS categoría Alta, ISO 27001 e ISO 20000-1: figuran en la web de Irontec. Confirma vigencia y alcance antes de ofertar.</li><li>ISO 9001, ISO 14001 y clasificación empresarial: no figuran en la web, por confirmar.</li>", "<li>ENS, ISO 27001, ISO 20000-1, ISO 9001, ISO 14001 y clasificación empresarial. La ficha avisa si el anuncio los pide; comprueba si los tienes en vigor.</li>"],
    [" con Irontec y ", " con tu empresa y "], ["contratos del ámbito de Irontec en los datos", "contratos de tu ámbito en los datos"], ["de las líneas de Irontec", "de tus líneas"],
    [" en los que Licit registra a Irontec o Irontec Seguridad como adjudicataria", ""], ["cite IVOZ, Proxmox o Asterisk", "cite Proxmox o Asterisk"], ["No coincide con lo que vende Irontec", "No coincide con lo que vendes"],
    ["Irontec aporta la plataforma, no el personal", "piden personal, no solo la plataforma"],
    ['Abre la página con tu sesión de Claude iniciada.', "Vuelve a entrar en tu cuenta."], ["Pide permiso de colaborador a quien te compartió la página.", "Revisa en Mi cuenta si la suscripción sigue activa."],
    ["fetch(f).then(r => { if (!r.ok) throw 0; return r.json(); })", "window.NUBE.datos(f)"],
    ['<script src="motor.js"></script>', '<script src="/supabase.js"></script><script src="/config.js"></script><script src="/nube.js"></script><script src="/app/puente.js"></script><script src="/motor.js"></script>'], ['<script src="mapa.js"></script>', '<script src="/app/mapa.js"></script>'],
    ['  $("c-cal").textContent = meta.calibra;', '  $("c-cal").textContent = "Todavía no hay resultados tuyos con los que medirlo. Marca lo que ganas y pierdes en Cartera.";']
  ], "index.html"); };

const pag = f => { const [, tit, desc] = f.s.match(/^<!--\s*(.*?)\s*\|\s*(.*?)\s*-->/), noi = f.n !== "index";
  return `<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${tit}</title><meta name="description" content="${desc}">${noi ? '<meta name="robots" content="noindex">' : `<meta property="og:title" content="${tit}"><meta property="og:description" content="${desc}"><link rel="canonical" href="${C.sitio}/">`}<link rel="icon" href="/marca.svg"><link rel="stylesheet" href="/letra.css"><link rel="stylesheet" href="/estilo.css"></head><body>\n${f.s.replace(/^<!--.*?-->\n/, "").replaceAll("{{logo}}", `<a class="logo" href="/"><img src="/marca.svg" alt="" width="30" height="30"><span>${cab}</span></a>`)}\n</body></html>`.replaceAll("{{nombre}}", C.nombre).replaceAll("{{precio}}", C.precio); };

fs.rmSync(D, { recursive: true, force: true });
const m = motor(); pon("motor.js", m); pon("app/index.html", app()); pon("app/mapa.js", lee(path.join(A, "mapa.js")));
for (const n of fs.readdirSync(path.join(__dirname, "paginas"))) { const b = n.replace(".html", ""), h = pag({ n: b, s: lee(path.join(__dirname, "paginas", n)).replaceAll("{{nombre}}", C.nombre) }); pon(b === "index" ? "index.html" : b === "404" ? "404.html" : b + "/index.html", h); }
for (const n of ["estilo.css", "nube.js"]) pon(n, lee(path.join(__dirname, n))); pon("app/puente.js", lee(path.join(__dirname, "puente.js")));
pon("config.js", "window.CONFIG = " + JSON.stringify({ url: C.supabase, clave: C.clave, sitio: C.sitio }) + ";\n");
pon("marca.svg", lee(path.join(A, "..", "marca", "logo.svg")).replace("iLicitación Go", C.nombre));
const N = path.join(__dirname, "node_modules"), F = path.join(N, "@fontsource-variable/hanken-grotesk/files");
pon("supabase.js", lee(path.join(N, "@supabase/supabase-js/dist/umd/supabase.js")));
for (const x of ["latin", "latin-ext"]) { fs.mkdirSync(path.join(D, "letra"), { recursive: true }); fs.copyFileSync(path.join(F, `hanken-grotesk-${x}-wght-normal.woff2`), path.join(D, "letra", x + ".woff2")); }
pon("letra.css", `@font-face{font-family:"Hanken Grotesk";src:url(/letra/latin-ext.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+2C60-2C7F}\n@font-face{font-family:"Hanken Grotesk";src:url(/letra/latin.woff2) format("woff2");font-weight:100 900;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+FEFF,U+FFFD}\n`);
// Nada propio de una empresa concreta puede salir a la web pública.
const mal = []; (function mira(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) mira(p); else if (/\.(html|js|css|json|svg)$/.test(e.name) && e.name !== "supabase.js") { const x = lee(p).match(/.{0,40}(irontec|ironsys|ivgrowth|ilicitaci[oó]n go|sb_secret|service_role).{0,40}/i); if (x) mal.push(e.name + ": " + x[0]); } } })(D);
if (mal.length) { console.error(mal.join("\n")); process.exit(1); }
console.log("web/dist lista");
