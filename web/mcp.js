// Genera supabase/functions/mcp/index.ts: la fuente más el motor de puntuación que usa la web. Uso: node web/construye.js && node web/mcp.js
const fs = require("fs"), path = require("path"), D = path.join(__dirname, "../supabase/functions/mcp");
const arma = () => { const m = fs.readFileSync(path.join(__dirname, "dist/motor.js"), "utf8").replace(/typeof window !== "undefined" \? window\.MOTOR : require\("[^"]*"\)/, "globalThis.MOTOR");
  if (/require\(/.test(m)) throw new Error("El motor todavía usa require");
  return "// @ts-nocheck\n// Generado con «node web/mcp.js» a partir de fuente.ts. No se edita a mano.\n" + fs.readFileSync(path.join(D, "fuente.ts"), "utf8").replace(/\r\n/g, "\n").replace("/* MOTOR */", () => m.trim()); };
module.exports = { arma };
if (require.main === module) { fs.writeFileSync(path.join(D, "index.ts"), arma()); console.log("supabase/functions/mcp/index.ts listo"); }
