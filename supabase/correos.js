// Correos de acceso que envía Supabase Auth, con la imagen y la voz de Adjudio. `node supabase/correos.js` escribe supabase/correos/*.html,
// que se pegan en Authentication → Emails. Sin imágenes ni enlaces de seguimiento: solo el enlace que necesita quien lo recibe.
const fs = require("fs"), path = require("path"), C = JSON.parse(fs.readFileSync(path.join(__dirname, "../web/config.json"), "utf8"));
const NOADA = "Si no lo has pedido tú, no hagas nada: tu cuenta sigue igual.";
const CORREOS = {
  confirmation: { panel: "Confirm sign up", asunto: "Confirma tu correo para entrar en Adjudio", h: "Confirma tu correo", p: ["Pulsa el botón para confirmar esta dirección y terminar de crear tu cuenta."], b: "Confirmar mi correo", nota: "Si no has creado una cuenta en Adjudio, no hagas nada." },
  invite: { panel: "Invite user", asunto: "Te han invitado a Adjudio", h: "Te han invitado a Adjudio", p: ["Adjudio ordena los contratos públicos según lo que hace tu empresa.", "Pulsa el botón para crear tu cuenta."], b: "Aceptar la invitación", nota: "Si no esperabas esta invitación, no hagas nada." },
  magic_link: { panel: "Magic link or OTP", asunto: "Tu enlace para entrar en Adjudio", h: "Entra en tu cuenta", p: ["Pulsa el botón para entrar. El enlace solo funciona una vez."], b: "Entrar en Adjudio", nota: NOADA },
  email_change: { panel: "Change email address", asunto: "Confirma tu nuevo correo en Adjudio", h: "Confirma el cambio de correo", p: ["Has pedido cambiar el correo de tu cuenta de {{ .Email }} a {{ .NewEmail }}.", "El cambio no se hace hasta que lo confirmes."], b: "Confirmar el cambio", nota: NOADA },
  recovery: { panel: "Reset password", asunto: "Cambia tu contraseña de Adjudio", h: "Cambia tu contraseña", p: ["Pulsa el botón para elegir una contraseña nueva. El enlace solo funciona una vez."], b: "Cambiar la contraseña", nota: "Si no lo has pedido tú, no hagas nada: tu contraseña sigue siendo la misma." },
  reauthentication: { panel: "Reauthentication", asunto: "Tu código de Adjudio", h: "Escribe este código", p: ["Lo necesitas para confirmar que eres tú:"], codigo: true, nota: "No lo compartas con nadie. Nunca te lo pediremos por teléfono ni por correo." }
};
const L = "font-family:'Hanken Grotesk',-apple-system,'Segoe UI',Roboto,Arial,sans-serif;", U = "{{ .ConfirmationURL }}";
const html = c => `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${c.asunto}</title></head>
<body style="margin:0;padding:0;background:#f3f8ff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f8ff;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px;"><tr><td style="padding:32px;${L}color:#1b2f4e;font-size:17px;line-height:1.55;">
<p style="margin:0 0 28px;font-size:22px;letter-spacing:-0.5px;">${C.marca[0]}<strong>${C.marca[1]}</strong></p>
<h1 style="margin:0 0 12px;font-size:26px;line-height:1.2;font-weight:500;letter-spacing:-0.5px;">${c.h}</h1>
${c.p.map(p => `<p style="margin:0 0 12px;">${p}</p>`).join("\n")}
${c.codigo ? `<p style="margin:16px 0 24px;font-size:34px;letter-spacing:6px;font-weight:600;">{{ .Token }}</p>` : `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:16px 0 24px;"><tr><td style="background:#2a6df5;border-radius:24px;"><a href="${U}" style="display:inline-block;padding:13px 26px;${L}font-size:17px;font-weight:600;color:#ffffff;text-decoration:none;">${c.b}</a></td></tr></table>
<p style="margin:0 0 20px;font-size:15px;color:#52647e;">¿No funciona el botón? Copia esta dirección en tu navegador:<br><a href="${U}" style="color:#1f5bd6;word-break:break-all;">${U}</a></p>`}
<p style="margin:0;padding-top:16px;border-top:1px solid #e2ebf6;font-size:15px;color:#52647e;">${c.nota}</p>
</td></tr></table>
<p style="margin:20px 0 0;${L}font-size:14px;color:#52647e;">${C.nombre} · <a href="${C.sitio}/" style="color:#52647e;">${new URL(C.sitio).hostname}</a></p>
</td></tr></table>
</body></html>
`;
module.exports = { CORREOS, html };
if (require.main === module) for (const k in CORREOS) { fs.writeFileSync(path.join(__dirname, "correos", k + ".html"), html(CORREOS[k])); console.log(`${k}.html → ${CORREOS[k].panel} · Asunto: ${CORREOS[k].asunto}`); }
