// Prepara web/datos: lo que se sube al almacén privado «datos», sin contratos ni textos de una empresa concreta.
const fs = require("fs"), path = require("path"), A = path.join(__dirname, "..", "app"), D = path.join(__dirname, "datos"); fs.mkdirSync(D, { recursive: true });
const lee = f => JSON.parse(fs.readFileSync(path.join(A, f), "utf8")), pon = (f, x) => fs.writeFileSync(path.join(D, f), JSON.stringify(x));
const m = lee("meta.json"); pon("meta.json", m.map(({ calibra, ...x }) => x)); pon("vencimientos.json", lee("vencimientos.json").filter(x => !x.mio)); for (const f of ["licitaciones.json", "competencia.json"]) pon(f, lee(f));
console.log("web/datos lista");
