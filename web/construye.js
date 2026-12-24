// Genera web/dist: landing, acceso, cuenta y la aplicación en versión neutra, sin nada propio de una empresa.
const fs = require("fs"), path = require("path"), D = path.join(__dirname, "dist"), A = path.join(__dirname, "..", "app");
const C = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
const lee = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const pon = (f, s) => { const p = path.join(D, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const cambia = (s, L, f) => { for (const [a, b] of L) { if (!s.includes(a)) throw new Error(f + ": ya no aparece «" + a.slice(0, 80) + "»"); s = s.split(a).join(b); } return s; };

const motor = () => lee(path.join(__dirname, "sectores.js")).replace(/^/, () => cambia(lee(path.join(A, "motor.js")), [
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
  ["son del ámbito de Irontec", "son del mismo ámbito"], [" || /irontec/i.test(p[1])", ""], ["norte: true", "norte: false"], ["el offering", "lo que ofreces"], ["n: \"Datos e IA\"", "n: \"Datos e inteligencia artificial\""], ["n: \"Cloud & IT\"", "n: \"Sistemas y nube\""], ["n: \"Comunicaciones\"", "n: \"Telefonía y comunicaciones\""]
], "motor.js"));

const cab = C.marca[0] + "<b>" + C.marca[1] + "</b>";
const app = () => { let s = lee(path.join(A, "index.html"));
  s = s.replace(/<meta name="claude:search"[^>]*>\n/, '<meta name="robots" content="noindex">\n').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '<link rel="stylesheet" href="/letra.css"><link rel="icon" href="/marca.svg">');
  s = s.replace(/<a href="#alertas"[^>]*>Alertas<\/a>/, "").replace(/<a href="#mcp"[^>]*>MCP<\/a>/, "").replace(/<section id="v-mcp" hidden>[\s\S]*?<\/section>\n\n(?=<section id="v-criterios")/, '<section id="v-mcp" hidden></section>\n\n').replace(/const PERFIL = `[^`]*`;/, 'const PERFIL = "";').replace(/const TAREAS = \{\n[\s\S]*?\n(?=function rico)/, "const TAREAS = {};\n");
  s = s.replace(/const FUEN = \[[\s\S]*?\]\];\n/, () => "const FUEN = " + JSON.stringify([
    ["PLACSP", "Los anuncios de todos los sectores publicados en la Plataforma de Contratación del Sector Público, que reúne al Estado, ayuntamientos y plataformas autonómicas. No entran los contratos menores."],
    ["TED", "Todos los contratos de compradores españoles con el plazo abierto en el diario oficial europeo."],
    ["Contratación pública de Euskadi", "Todas las licitaciones abiertas, de cualquier tema e importe. Solo se quitan los contratos menores."],
    ["Licit", "Un complemento para tecnología: anuncios en plazo y adjudicaciones anteriores."]]) + ";\n");
  return cambia(s, [
    ["el offering", "lo que ofreces"], ["<label>Línea<select", "<label>Actividad<select"], ["con qué línea coincide", "con qué actividad coincide"], ["No coincide con ninguna línea", "No coincide con ninguna actividad"], ["un peso y una línea activos", "un peso y una actividad activos"],
    ['Desmarca una línea para dejar de puntuarla.', 'Desmarca una actividad para dejar de puntuarla, o <a href="/alta/?editar=1">añade otras en tu perfil</a>.'],
    ['placeholder="ciberseguridad, desarrollo web, telefonía"', 'placeholder="Un servicio, un producto o un organismo"'], ['placeholder="Servicio de centralita virtual y telefonía IP"', 'placeholder="Servicio de limpieza de colegios públicos"'], ['placeholder="72260000"', 'placeholder="90911200"'],
    ["  puntuaTodo(); pintaClaves(); ruta();\n", "  cfg = await window.NUBE.criterios(); puntuaTodo(); pintaClaves(); ruta();\n"], ["parecidos adjudicados desde 2024.", "parecidos ya adjudicados."],
    ["-//iLicitacion Go//ES", "-//" + C.nombre + "//ES"], ["i<b>licitación</b> go", cab], ["iLicitación Go", C.nombre],
    ['<button class="b" id="act-b" hidden>Actualizar ahora</button>', '<button id="act-b" style="display:none" hidden></button><a class="b" style="text-decoration:none" href="/cuenta/">Mi cuenta</a>'],
    ["Contratos adjudicados del ámbito de Irontec cuyo plazo", "Contratos adjudicados cuyo plazo"], ['<option value="mio">Contratos de Irontec</option>', ""],
    ['<option value="norte">Norte</option>', ""], ['<option value="cli">Organismos ya clientes</option>', ""], ['["propias", "zonas", "certs", "factura", "nueva", "sola"]', '["propias", "zonas", "certs", "factura", "nueva", "sola", "lineas", "min", "ute", "max"]'],
    ["Quién gana contratos parecidos a los de Irontec. Solo cuenta los de organismos con licitación abierta y los que vencen pronto: sirve para comparar, no es la cuota total de cada empresa.", "Quién ha ganado contratos de tus actividades en los últimos meses, según los anuncios oficiales. Sirve para comparar: no es la cuota total de cada empresa."],
    ["según lo que vende Irontec", "según lo que vende tu empresa"], [" Para traer anuncios nuevos está «Actualizar ahora».", ""],
    ["<li>ENS categoría Alta, ISO 27001 e ISO 20000-1: figuran en la web de Irontec. Confirma vigencia y alcance antes de ofertar.</li><li>ISO 9001, ISO 14001 y clasificación empresarial: no figuran en la web, por confirmar.</li>", "<li>ISO 9001, ISO 14001, ISO 45001, ENS, ISO 27001, ISO 20000-1 y clasificación empresarial. La ficha avisa si el anuncio los pide; comprueba si los tienes en vigor.</li>"],
    [" con Irontec y ", " con tu empresa y "], ["contratos del ámbito de Irontec en los datos", "contratos de tu ámbito en los datos"], ["de las líneas de Irontec", "de tus líneas"],
    [" en los que Licit registra a Irontec o Irontec Seguridad como adjudicataria", ""], ["salvo que ya sea cliente o cite IVOZ, Proxmox o Asterisk", "salvo que ya sea cliente"], ["No coincide con lo que vende Irontec", "No coincide con lo que vendes"],
    ["Irontec aporta la plataforma, no el personal", "piden personal, no solo la plataforma"],
    ['Abre la página con tu sesión de Claude iniciada.', "Vuelve a entrar en tu cuenta."],     ['queda guardado para quien use esta página.</p>', 'queda guardado para todo tu equipo.</p><p style="margin-bottom:20px"><a class="b" style="text-decoration:none" href="/alta/?editar=1">Editar el perfil de tu empresa</a></p>'],
    ['<label class="ck"><input type="checkbox" id="c-norte">', '<label class="ck" hidden style="display:none"><input type="checkbox" id="c-norte">'],
    ["Pide permiso de colaborador a quien te compartió la página.", "Revisa en Mi cuenta si la suscripción sigue activa."],
    ["fetch(f).then(r => { if (!r.ok) throw 0; return r.json(); })", "window.NUBE.datos(f)"],
    ['<script src="motor.js"></script>', '<script src="/supabase.js"></script><script src="/config.js"></script><script src="/nube.js"></script><script src="/app/puente.js"></script><script src="/motor.js"></script>'], ['<script src="mapa.js"></script>', '<script src="/app/mapa.js"></script>'],
    ['  $("c-cal").textContent = meta.calibra;', '  $("c-cal").textContent = "Todavía no hay resultados tuyos con los que medirlo. Marca lo que ganas y pierdes en Cartera.";']
  ], "index.html"); };

// Guías y noticias: cada archivo empieza con <!-- Título | Descripción | Fecha | Fuente=enlace ; … -->
const TIPOS = { guias: { n: "Guías", t: "Guías para ganar contratos públicos", d: "Explicaciones claras sobre cómo licitar en España: plazos, solvencia, importes y documentos, con la ley al lado." }, noticias: { n: "Noticias", t: "Noticias de contratación pública", d: "Cambios en las normas y en la forma de comprar del sector público, explicados para quien se presenta a licitaciones." } };
const largo = f => new Date(f + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
const ARTS = Object.fromEntries(Object.keys(TIPOS).map(k => [k, fs.readdirSync(path.join(__dirname, "contenido", k)).map(n => { const s = lee(path.join(__dirname, "contenido", k, n)), [t, d, f, u] = s.match(/^<!--\s*(.*?)\s*-->/)[1].split(" | "); return { k, slug: n.replace(".html", ""), t, d, f, u: u.split(" ; ").map(x => { const i = x.indexOf("="); return [x.slice(0, i), x.slice(i + 1)]; }), s: s.replace(/^<!--.*?-->\n/, "") }; }).sort((a, b) => b.f.localeCompare(a.f) || (a.slug > b.slug ? 1 : -1))]));
ARTS.guias.sort((a, b) => ["como-presentarse-a-una-licitacion", "solvencia-economica-y-tecnica", "procedimiento-abierto-simplificado"].includes(b.slug) - ["como-presentarse-a-una-licitacion", "solvencia-economica-y-tecnica", "procedimiento-abierto-simplificado"].includes(a.slug));
const lista = X => `<ul class="arts">${X.map(a => `<li>${a.k === "noticias" ? `<time datetime="${a.f}">${largo(a.f)}</time>` : ""}<h3><a href="/${a.k}/${a.slug}/">${a.t}</a></h3><p>${a.d}</p></li>`).join("")}</ul>`;
const CAB = '<header><div class="an">{{logo}}<nav aria-label="Principal"><a class="oc" href="/#como">Cómo funciona</a><a class="oc" href="/#precio">Precio</a><a class="oc" href="/guias/">Guías</a><a class="oc" href="/noticias/">Noticias</a><a href="/acceso/">Entrar</a><a class="b p" href="/acceso/#registro">Regístrate<span class="oc">gratis</span></a></nav></div></header>';
const PIE = '<footer><div class="an"><span>{{nombre}}, en versión de prueba</span><nav aria-label="Pie"><a href="/guias/">Guías</a><a href="/noticias/">Noticias</a><a href="/legal/">Privacidad y condiciones</a></nav></div></footer>';
require("./sectores.js"); const { LINEAS } = require("../app/motor.js"), SECT = Object.values(LINEAS).reduce((a, x) => ((a[x.g] ??= []).push(x.s ? x.n : { Comunicaciones: "Telefonía y comunicaciones", "Cloud & IT": "Sistemas y nube", Ciberseguridad: "Ciberseguridad", Software: "Software", "Datos e IA": "Datos e inteligencia artificial", Ironsys: "Seguridad electrónica" }[x.n]), a), {});
const ORDEN = ["Obras y mantenimiento", "Limpieza y medio ambiente", "Salud", "Educación y servicios sociales", "Alimentación y hostelería", "Transporte y vehículos", "Ingeniería y consultoría", "Tecnología", "Comunicación, cultura y deporte", "Seguridad y emergencias", "Suministros", "Seguros, finanzas e inmuebles"];
const sectores = () => `<ul class="sect">${ORDEN.map(g => { if (!SECT[g]) throw new Error("Falta el sector " + g); return `<li><h3>${g}</h3><p>${SECT[g].join(", ")}</p></li>`; }).join("")}</ul>`;
const trozos = s => s.replaceAll("{{cabecera}}", CAB).replaceAll("{{sectores}}", sectores()).replaceAll("{{actividades}}", Object.keys(LINEAS).length - 1).replaceAll("{{pie}}", PIE).replace(/\{\{ultimas:(\w+):(\d+)\}\}/g, (_, k, n) => lista(ARTS[k].slice(0, +n)));
const articulo = a => { const url = `${C.sitio}/${a.k}/${a.slug}/`, otros = ARTS[a.k].filter(x => x !== a).slice(0, 3);
  return `<!-- ${a.t} | ${a.d} -->\n${CAB}<main class="art"><p class="mig"><a href="/${a.k}/">${TIPOS[a.k].n}</a></p><h1>${a.t}</h1>${a.s.replace("</p>", `</p><p class="fe">${a.k === "guias" ? "Revisada el " : ""}<time datetime="${a.f}">${largo(a.f)}</time></p>`)}<h2>Fuentes</h2><ul>${a.u.map(([n, l]) => `<li><a href="${l}" rel="noopener">${n}</a></li>`).join("")}</ul><p class="sec peq">Información general. Para un contrato concreto manda siempre el pliego.</p><div class="caja"><h3>Busca contratos que encajen con tu empresa</h3><p>Responde ocho preguntas y mira qué licitaciones te convienen. 5 días gratis, sin tarjeta.</p><a class="b p" href="/acceso/#registro">Regístrate gratis</a></div></main><div class="an"><h2 style="font-size:26px">Sigue leyendo</h2>${lista(otros)}</div>${PIE}<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": a.k === "noticias" ? "NewsArticle" : "Article", headline: a.t, description: a.d, datePublished: a.f, dateModified: a.f, inLanguage: "es", mainEntityOfPage: url, author: { "@type": "Organization", name: C.nombre }, publisher: { "@type": "Organization", name: C.nombre } }).replace(/</g, "\\u003c")}</script>`; };

const pag = f => { const [, tit, desc] = f.s.match(/^<!--\s*(.*?)\s*\|\s*(.*?)\s*-->/), noi = f.ruta == null;
  return `<!DOCTYPE html>\n<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${tit}</title><meta name="description" content="${desc}">${noi ? '<meta name="robots" content="noindex">' : `<meta property="og:type" content="${f.ruta.split("/").length > 2 ? "article" : "website"}"><meta property="og:locale" content="es_ES"><meta property="og:title" content="${tit}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${C.sitio}/${f.ruta}"><link rel="canonical" href="${C.sitio}/${f.ruta}">`}<link rel="icon" href="/marca.svg"><link rel="stylesheet" href="/letra.css"><link rel="stylesheet" href="/estilo.css"></head><body>\n${f.s.replace(/^<!--.*?-->\n/, "").replaceAll("{{logo}}", `<a class="logo" href="/"><img src="/marca.svg" alt="" width="30" height="30"><span>${cab}</span></a>`)}\n</body></html>`.replaceAll("{{nombre}}", C.nombre).replaceAll("{{precio}}", C.precio); };

fs.rmSync(D, { recursive: true, force: true });
const m = motor(); pon("motor.js", m); pon("app/index.html", app()); pon("app/mapa.js", lee(path.join(A, "mapa.js")));
for (const n of fs.readdirSync(path.join(__dirname, "paginas"))) { const b = n.replace(".html", ""), h = pag({ ruta: b === "index" ? "" : null, s: trozos(lee(path.join(__dirname, "paginas", n)).replaceAll("{{nombre}}", C.nombre)) }); pon(b === "index" ? "index.html" : b === "404" ? "404.html" : b + "/index.html", h); }
for (const k in TIPOS) { const T = TIPOS[k]; pon(k + "/index.html", pag({ ruta: k + "/", s: `<!-- ${T.t} | ${T.d} -->\n${CAB}<main class="an ind"><h1>${T.t}</h1><p class="ent">${T.d}</p>${lista(ARTS[k])}</main>${PIE}` })); for (const a of ARTS[k]) pon(`${k}/${a.slug}/index.html`, pag({ ruta: `${k}/${a.slug}/`, s: articulo(a) })); }
const HOY = ARTS.guias.concat(ARTS.noticias).map(a => a.f).sort().at(-1), URLS = [["", HOY], ["guias/", HOY], ["noticias/", ARTS.noticias[0].f], ...ARTS.guias.concat(ARTS.noticias).map(a => [`${a.k}/${a.slug}/`, a.f])];
pon("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${URLS.map(([u, f]) => `<url><loc>${C.sitio}/${u}</loc><lastmod>${f}</lastmod></url>`).join("")}</urlset>\n`);
pon("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${C.sitio}/sitemap.xml\n`);
for (const n of ["estilo.css", "nube.js", "perfil.js", "alta.js"]) pon(n, lee(path.join(__dirname, n))); pon("app/puente.js", lee(path.join(__dirname, "puente.js")));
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
