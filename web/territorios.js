// Una página por comunidad autónoma, con sus contratos abiertos, sus organismos y sus sectores. Los datos salen de zonas.json (portada.js).
const PLACSP = "https://contrataciondelestado.es/";
const T = {
  "Andalucía": { s: "andalucia", n: "Andalucía", en: "en Andalucía", p: ["el portal de contratación de la Junta de Andalucía", "https://www.juntadeandalucia.es/haciendayadministracionpublica/apl/pdc-front-publico/perfiles-licitaciones/buscador-general"] },
  "Aragón": { s: "aragon", n: "Aragón", en: "en Aragón" },
  "Asturias": { s: "asturias", n: "Asturias", en: "en Asturias" },
  "Illes Balears": { s: "baleares", n: "Baleares", en: "en Baleares" },
  "Canarias": { s: "canarias", n: "Canarias", en: "en Canarias" },
  "Cantabria": { s: "cantabria", n: "Cantabria", en: "en Cantabria" },
  "Castilla-La Mancha": { s: "castilla-la-mancha", n: "Castilla-La Mancha", en: "en Castilla-La Mancha" },
  "Castilla y León": { s: "castilla-y-leon", n: "Castilla y León", en: "en Castilla y León" },
  "Cataluña": { s: "cataluna", n: "Cataluña", en: "en Cataluña", p: ["la Plataforma de serveis de contractació pública de la Generalitat", "https://contractaciopublica.cat/"] },
  "Comunitat Valenciana": { s: "comunidad-valenciana", n: "Comunidad Valenciana", en: "en la Comunidad Valenciana" },
  "Extremadura": { s: "extremadura", n: "Extremadura", en: "en Extremadura" },
  "Galicia": { s: "galicia", n: "Galicia", en: "en Galicia", p: ["Contratos Públicos de Galicia", "https://www.contratosdegalicia.gal/"] },
  "La Rioja": { s: "la-rioja", n: "La Rioja", en: "en La Rioja" },
  "Madrid": { s: "madrid", n: "Madrid", en: "en la Comunidad de Madrid", p: ["el portal de contratos públicos de la Comunidad de Madrid", "https://contratos-publicos.comunidad.madrid/"] },
  "Murcia": { s: "murcia", n: "Murcia", en: "en la Región de Murcia" },
  "Navarra": { s: "navarra", n: "Navarra", en: "en Navarra", p: ["el Portal de Contratación de Navarra", "https://hacienda.navarra.es/sicpportal/"] },
  "País Vasco": { s: "pais-vasco", n: "País Vasco", en: "en el País Vasco", p: ["Contratación Pública en Euskadi", "https://www.contratacion.euskadi.eus/"] }
};
const y = L => L.length < 2 ? L.join("") : L.slice(0, -1).join(", ") + " y " + L.at(-1);

function pagina(z, { Z, SECTORES, V, ico, form, otras }) {
  const t = T[z], d = Z.z[z], { mil, eur, e, dia } = V, S = Object.entries(d.sec).sort((a, b) => b[1][0] - a[1][0]), top = S.slice(0, 3).map(([s]) => SECTORES[s].toLowerCase());
  const dif = d.med && Z.med ? d.med / Z.med - 1 : 0, comp = Math.abs(dif) < .08 ? "muy parecido al del conjunto de España" : `${dif > 0 ? "más" : "menos"} que en el conjunto de España, donde son ${eur(Z.med)}`;
  const enNav = z === "Navarra";
  return `<!-- Licitaciones ${t.en} abiertas ahora | Licitaciones y contratos públicos abiertos ${t.en}: cuántos hay por sector, qué importes tienen, qué organismos compran más y cuándo cierran. -->
{{cabecera}}<main class="vert">
<div class="hero"><div class="an"><div class="hiz"><p class="mig"><a href="/licitaciones/">Licitaciones abiertas</a></p><h1>Licitaciones ${t.en}</h1><p class="ent">Contratos públicos que admiten ofertas ${t.en}. Elige a qué te dedicas y mira cuántos hay para ti.</p>
${form.replace('<form id="ini">', `<form id="ini" data-zona="${z}">`).replace(/<p class="viv"[\s\S]*?<\/p>/, () => `<p class="viv" id="viv" aria-live="polite"><b>${mil(d.n)}</b> contratos públicos admitían ofertas ${t.en} el ${dia(Z.fecha)}.</p>`)}</div>
<div class="rad"><canvas id="rad" aria-hidden="true"></canvas><span id="eti" hidden></span></div></div></div>
<section><div class="an dosc"><div><h2>Qué se contrata ${t.en}</h2><p class="sec ap">Lo que más se compra ahora es ${y(top)}.</p>${d.med ? `<p class="sec ap">La mitad de los contratos supera los <strong>${eur(d.med)}</strong> sin IVA, ${comp}.</p>` : ""}<p class="sec ap"><strong>${mil(d.semana)}</strong> cierran en los próximos siete días. Lo normal es tener unos <strong>${d.dias} días</strong> por delante.</p><p class="sec peq ap">Datos del ${dia(Z.fecha)}, de anuncios públicos. Algunos contratos no encajan en ningún sector y no salen en la tabla.</p></div><table class="acts"><caption class="ocu">Contratos abiertos ${t.en} por sector</caption><thead><tr><th scope="col">Sector</th><th scope="col">Abiertos</th><th scope="col">Importe típico</th></tr></thead><tbody>${S.map(([s, [n, m]]) => `<tr><th scope="row"><a href="/licitaciones/${s}/">${SECTORES[s]}</a></th><td>${mil(n)}</td><td>${m ? eur(m) : "Sin dato"}</td></tr>`).join("")}</tbody></table></div></section>
${d.ej.length ? `<section><div class="an"><h2>Contratos abiertos ${t.en}</h2><p class="sec ap">Una selección de los más recientes, por fecha de cierre. El enlace lleva al anuncio oficial.</p><ul class="ejs">${d.ej.map(x => `<li><strong><a href="${e(x.u)}" rel="noopener nofollow">${e(x.t)}</a></strong><span>${e(x.o)} · ${SECTORES[x.s]}</span><b>${mil(x.i)} €</b><small>Cierra el ${dia(x.l).replace(/ de \d+$/, "")}</small></li>`).join("")}</ul></div></section>` : ""}
<section><div class="an dosc"><div><h2>Quién compra más ${t.en}</h2><p class="sec ap">Hay ${mil(d.orgs)} organismos con contratos abiertos. Estos son los que más tienen ahora.</p></div><table class="acts"><caption class="ocu">Organismos con más contratos abiertos ${t.en}</caption><thead><tr><th scope="col">Organismo</th><th scope="col">Abiertos</th></tr></thead><tbody>${d.org.map(([n, c]) => `<tr><th scope="row">${e(n)}</th><td>${mil(c)}</td></tr>`).join("")}</tbody></table></div></section>
<section><div class="an dosc"><h2>Dónde se publican</h2><div>${t.p ? `<p class="sec ap">La comunidad publica en <a href="${t.p[1]}" rel="noopener">${t.p[0]}</a>. Los anuncios llegan también a la <a href="${PLACSP}" rel="noopener">Plataforma de Contratación del Sector Público</a>, donde están los de la Administración del Estado y los de muchos ayuntamientos.</p>` : `<p class="sec ap">La mayoría se publica en la <a href="${PLACSP}" rel="noopener">Plataforma de Contratación del Sector Público</a>, que reúne los anuncios del Estado, de la comunidad y de los ayuntamientos.</p>`}<p class="sec ap">Los contratos de más importe salen además en el <a href="https://ted.europa.eu/es/" rel="noopener">diario europeo TED</a>. Aquí los juntamos y quitamos los repetidos.</p><p class="sec ap">Puedes presentarte aunque tu empresa esté en otra comunidad. Revisa en el pliego si piden medios o tiempos de respuesta en la zona.${enNav ? " En Navarra, la comunidad y sus ayuntamientos siguen además una ley de contratos propia, la Ley Foral 2/2018." : ""}</p></div></div></section>
<section><div class="an"><h2>Si es tu primera vez</h2>{{ultimas:guias:3}}</div></section>
<section class="otr"><div class="an"><h2>Otras comunidades</h2>${otras}</div></section>
</main>{{pie}}<script src="/config.js"></script><script src="/puntos.js"></script><script src="/motor.js"></script><script src="/perfil.js"></script><script src="/radar.js"></script>`;
}
module.exports = { T, pagina };
