<img src="marca/logo.svg" width="72" alt="iLicitación Go">

# iLicitación Go

Radar de licitaciones públicas para Irontec. Reúne anuncios de cuatro fuentes, los puntúa de 0 a 100 contra el offering de Irontec y los deja listos para que quien vende decida go o no-go.

## Cómo funciona

```mermaid
flowchart LR
  subgraph Fuentes
    L[Licit] & T[TED] & E[Euskadi] & P[PLACSP]
  end
  Fuentes --> C[carga/actualiza.py] --> J[(app/*.json)]
  J --> W[Página iLicitación Go]
  J --> A[alertas/] --> M[Correo]
  J --> S[mcp/servidor.js] --> Q[Preguntas a Claude]
  W -- «Actualizar ahora» --> R[Tarea de peticiones] --> C
```

| Carpeta | Qué hace |
| --- | --- |
| `app/` | La página y `motor.js`, el motor de puntuación. Lo comparten la página, la carga, las alertas y el MCP |
| `carga/` | Descarga, unifica, quita duplicados, busca competencia y calcula vencimientos |
| `alertas/` | `alertas.js` prepara el correo; `enviar.py` lo envía |
| `mcp/` | Servidor MCP para preguntar en lenguaje natural |
| `semilla/` | Contratos públicos de Irontec y datos de calibración |
| `web/` | Versión pública con registro y suscripción: portada, acceso, cuenta y la aplicación en `/app/` |
| `supabase/` | Base de datos, permisos y funciones de pago de la versión pública |
| `pruebas/` | Pruebas automáticas |
| `datos/` | Estado local. No se sube al repositorio |

Requisitos: Python 3.10 o posterior, Node 20 o posterior y `curl`. No hay dependencias que instalar.

## Actualizar los datos

```
python carga/actualiza.py
```

- La primera vez tarda bastante, porque descarga el histórico de mercado y los anuncios recientes de PLACSP. Después solo pide lo nuevo.
- Si una fuente no responde, se conservan sus datos anteriores y la página lo dice.
- Si el resultado tiene menos de la mitad de licitaciones que la carga anterior, no se sustituye nada.
- La última línea es un resumen en JSON. El código de salida es 0 si los datos se pueden subir.

Para recuperar anuncios antiguos de PLACSP, que se puede cortar y reanudar:

```
python carga/placsp.py 643 fondo 2026-11-16
python carga/placsp.py 1044 fondo 2026-11-16
```

## Cómo puntúa

Suma cinco factores: encaje con el offering (45), tamaño (15), territorio y cliente (15), competencia (15) y plazo (10). A partir de 68 encaja; de 48 a 67 conviene revisarla. Pesos, límites y líneas se cambian en Criterios dentro de la página.

De los 52 contratos públicos de Irontec con ficha en Licit, 41 saldrían como «encaja», 7 como «revisar» y 4 como «descartada». El motor se ajustó con esos mismos contratos, así que con licitaciones nuevas acertará algo menos.

## Página

Está pensada para los comerciales de Irontec. Tiene nueve secciones:

| Sección | Para qué |
| --- | --- |
| Hoy | Oportunidades sin decidir, próximas acciones de cada comercial y contratos que se renuevan pronto |
| Oportunidades | Buscar, filtrar y ver la ficha completa de cada licitación |
| Mapa | Oportunidades, licitaciones o renovaciones por comunidad autónoma |
| Cartera | Lo que está en estudio, en Go u ofertado, por comercial. Incluye calendario y resultado de lo ganado y perdido |
| Renovaciones | Contratos de otros proveedores que terminan pronto |
| Competencia | Qué empresas ganan contratos parecidos, con qué baja y cuándo les vencen |
| Alertas | Qué se avisa por correo y a quién |
| Criterios | Qué se busca en cada fuente, qué palabras y códigos cuentan, cómo se reparten los puntos y qué descarta. También se cambian los valores |
| MCP | Cómo preguntar desde Claude, con ejemplos |

Al pulsar «La estudio», la oportunidad queda asignada con un primer paso y una fecha a dos días, saltando fines de semana y festivos nacionales.

Funciones para trabajar cada oferta:

- Precio orientativo según la baja habitual de contratos parecidos, con aviso si la baja es muy alta. Es una estimación: mandan la fórmula y el umbral del pliego.
- Lista de nueve pasos para preparar la oferta.
- Aviso si cambia el plazo o el presupuesto de algo que se sigue, en la página y en el correo.
- Motivo, ganador y precio al cerrar, para ver por qué se gana y se pierde.
- Búsquedas guardadas del equipo, licitaciones parecidas y resumen para copiar.
- Exportación a CSV para Excel y fechas en `.ics` para el calendario.

Es un artifact de Claude: `app/index.html`, `app/motor.js`, `app/mapa.js` y los cuatro JSON. Usa las capacidades `db` (seguimiento, criterios, alertas, búsquedas y peticiones), `sample` (botones de Claude) y `downloads` (exportaciones). Fuera de Claude se puede abrir con cualquier servidor estático, pero sin guardar nada.

La página no puede llamar a otras webs. Por eso «Actualizar ahora» deja una petición en `solicitudes/actualizar`, y una tarea programada la atiende:

| `estado` | Significado |
| --- | --- |
| `pedida` | Alguien ha pulsado el botón |
| `en curso` | La tarea está cargando datos |
| `hecha` / `error` | Resultado de la última carga |

## Alertas por correo

Los ajustes (destinatarios, frecuencia, puntuación, líneas, comunidad y margen de cierre) se cambian en Alertas dentro de la página. Para enviar:

1. Crea `datos/envio.json` con las direcciones autorizadas: `{"autorizados": ["persona@empresa.com"]}`. Quien edita la página no puede enviar a una dirección que no esté aquí.
2. Define `RADAR_SMTP_HOST`, `RADAR_SMTP_PORT`, `RADAR_SMTP_USER`, `RADAR_SMTP_CLAVE` y, si quieres, `RADAR_SMTP_DE` y `RADAR_URL` como variables de entorno.
3. Prepara y envía:

```
node alertas/alertas.js ajustes.json datos/correo.json
python alertas/enviar.py datos/correo.json
```

`ajustes.json` es una copia de lo que guarda la página: `{ "alertas": …, "criterios": …, "seguimiento": { id: … } }`. Cada licitación se avisa una sola vez.

## Preguntar con el MCP

```
claude mcp add --scope user ilicitacion-go -- node RUTA/otea/mcp/servidor.js
```

| Herramienta | Para qué |
| --- | --- |
| `resumen` | Fecha de los datos y las mejores oportunidades |
| `buscar_licitaciones` | Buscar por texto, línea, comunidad, importe o plazo |
| `ver_licitacion` | Ficha, criterios, pliegos y competencia |
| `contratos_que_vencen` | Contratos de otros proveedores que terminan pronto |
| `empresa_competidora` | Contratos, baja habitual y vencimientos de una empresa |
| `precio_orientativo` | Precio de referencia de una licitación |
| `puntuar` | Puntuar una licitación que no está cargada |
| `consultar_licit` | Consultar en directo el histórico de Licit |

El servidor es de solo lectura y corre en local. No ve el seguimiento ni las notas, que están en la página.

## Versión pública: Adjudio

Web estática en Render, con Supabase para cuentas y datos y Stripe para la suscripción. `web/construye.js` genera la web a partir de `app/` y se detiene si queda algún nombre propio o una clave.

```
cd web && npm ci && npm run build
```

- **Datos legales**: el titular, el NIF, el domicilio y el correo de contacto van en `legal`, dentro de `web/config.json`. Salen en la página de privacidad y en el alta. Mientras falte alguno, esas páginas dicen que se publicarán antes de abrir la beta: hay que rellenarlos antes. La página promete borrar la lista de la beta como muy tarde al acabar 2027: hay que hacerlo a mano en `lista_beta` y en los avisos que llegan a `info@adjudio.es`. Lo mismo si alguien pide que se borren sus datos.
- **Render**: sitio estático. `render.yaml` tiene la orden de construcción, la carpeta y las cabeceras de seguridad.
- **Supabase**: ejecuta `supabase/migrations/`, lanza la carga diaria para llenar el almacén privado `datos` y despliega las funciones `pago` y `stripe-webhook` sin verificación JWT (comprueban la sesión y la firma por su cuenta).
- **Datos diarios**: `.github/workflows/datos.yml` descarga, puntúa y sube los datos cada mañana desde GitHub, sin ningún ordenador encendido. No necesita claves: GitHub firma quién es y la función `carga` de Supabase le da enlaces temporales solo para esos ficheros. Si cambias de repositorio, actualiza su número en esa función. `web/sube.js` sube los cuatro archivos y `web/estado.js` guarda el histórico en el almacén privado `estado`. También se puede lanzar a mano desde Actions.
- **Asistente con IA**: la función `asistente` conoce a la empresa por lo que cuenta, su web o su material, busca contratos con texto libre, elige los mejores, resume pliegos, valora si presentarse, hace el plan de la oferta (solvencia, puntos y pasos), escribe los documentos y los repasa con DeepSeek. El material (`web/material.js`) se lee en el navegador y no se suben los archivos: el texto, ya sin correos, teléfonos ni DNI, va en `docs` (`config/material` es el índice, `fichas/material:*` los textos y `config/ficha` lo que la IA ha entendido). El filtro de datos personales está repetido en el servidor y una prueba comprueba que son iguales. Cada llamada deja en los registros de la función los tokens gastados, sin textos. Se enciende al poner el secreto `DEEPSEEK_API_KEY` en Supabase; sin él, con una clave mal copiada o sin saldo, la web no enseña esas opciones. Para saber en qué estado está: `curl https://inqhkjplqgwwbrfipcqv.supabase.co/functions/v1/asistente` (`lista`, `sin clave`, `clave no válida` o `sin saldo`). La interfaz está en `web/buscador.js` (Oportunidades), `web/guia.js` (apartado «Preparar ofertas»: ofertas en marcha, en qué paso está cada una y cómo empezar otra), `web/oferta.js` (los pasos encadenados y los documentos por sobres) y `web/word.js` (descarga en Word). Los datos de quien firma y el precio no se envían a la IA: escribe marcas como `{{nif}}` y el navegador las rellena al descargar. Los pasos se encadenan en el navegador y se paran para que decida la persona; cada uno se guarda al terminar, y el paso en que está una oferta se calcula de lo guardado (`mira`, en `web/guia.js`). Un pliego subido por la empresa se guarda en trozos en `fichas/pliego:propio-*` y su resumen, en `…:res`: nunca pasa a `resumenes`, que es común a todas. Los topes de uso están en `TOPE`, al principio de la función.
- **Secretos de las funciones**, solo en Supabase: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SITIO` y, si se activa Stripe Tax, `STRIPE_IMPUESTOS=1`.
- **Stripe**: un precio mensual con la clave de búsqueda `equipo_mensual` y un webhook con los eventos `customer.subscription.*`.
- **Correos de acceso**: confirmar la cuenta, cambiar la contraseña y otros cuatro. Los envía Supabase Auth desde `info@adjudio.es` (`smtp.dondominio.com`, puerto 587; la contraseña solo está en Supabase). Los textos están en `supabase/correos.js`: al cambiarlos, ejecuta `node supabase/correos.js` y pega cada archivo de `supabase/correos/` en Authentication, Emails.
- **Beta de 2027**: todavía no está abierta. «Suscríbete a la beta» lleva a `/acceso/#registro`, que guarda el correo, el teléfono y los sectores (opcionales), la actividad y la zona en la tabla `lista_beta` de Supabase. Los sectores son los de `SECTORES`, en `web/portada.js`; si cambian, hay que cambiarlos también en `lista_beta` y en la función `aviso-beta` (lo comprueba `pruebas/beta.js`). Solo se ve y se exporta desde el panel de Supabase; al avisar a alguien, anota la fecha en `avisada`. Quien ya tiene cuenta entra como siempre, y los enlaces de invitación de los equipos siguen creando cuentas. Para abrirla: cambia en `acceso.html` el modo `beta` por `registro` y en la base de datos el valor inicial de `prueba_hasta`, que ahora da 5 días.
- **Aviso de cada alta**: la base de datos lo pone en cola (`avisos_beta`) y la función `aviso-beta` lo envía a `info@adjudio.es` por el correo de DonDominio (puerto 465; Supabase bloquea el 25 y el 587). Si falla, el motivo queda en `fallo` y se reintenta a los 5 minutos, 30, 2 horas y cada 12. Como mucho 10 correos por hora y 40 al día: si hay más altas, van juntas.
- **Quién decide y a quién preguntar**: la ficha enseña el órgano que decide (y si es un cargo o un órgano colegiado), el organismo del que depende, su teléfono y correo oficiales, la unidad de contacto, hasta cuándo se puede preguntar, dónde se recurre y los enlaces a la memoria, la mesa y las actas. Lo que falta no se enseña. `carga/organismos.py` filtra el contacto antes de guardarlo: nunca pasa un nombre de persona, un correo con nombre o apellidos, un móvil ni un DNI, y ante la duda se deja fuera. Los documentos solo se enlazan, no se descargan: lo prohíbe el robots.txt de la Plataforma. Al cambiar lo que se guarda de cada anuncio, sube `VER` en `carga/placsp.py` y se releerán los anuncios ya guardados.
- **Sectores**: `web/sectores.js` define las actividades (código CPV y palabras) y se añade al motor solo en la web. `carga/amplio.js` prepara los anuncios de todos los sectores; la versión de Irontec sigue recibiendo solo tecnología.
- **Registro guiado**: `web/alta.js` hace cuatro preguntas, crea la empresa y enseña los contratos; otras cuatro son opcionales (`/alta/?afinar=1`). `web/perfil.js` convierte las respuestas en criterios de puntuación, `web/hallazgos.js` cuenta los contratos y escribe los motivos, y `web/alta.css` lleva los estilos. `/alta/?editar=1` cambia una respuesta suelta.
- **Primera entrada**: `web/primeros.js` pone en el inicio una lista de primeros pasos y los textos de cuando no hay contratos. Guarda en `config/primeros` qué preguntas opcionales están respondidas y qué pasos ha hecho cada persona. Las empresas sin ese documento no ven la lista. Los correos y la medición propuestos están en `propuestas/onboarding.md`.
- **Menú e inicio de Adjudio**: `web/distribucion.js` recoloca la página ya construida: Inicio (`#hoy`), Contratos (`#radar`), Ofertas (`#seguimiento`), Preparar (`#ofertas`), Mercado (`#competencia`, `#vencimientos`, `#mapa`) y Tu empresa (`#criterios`, `#documentos`, `#conexiones`, `#mcp` y la cuenta). Las direcciones no cambian con los nombres. `web/panel.js` pinta las cifras y el estado de las ofertas, y `web/panel.css` lleva los estilos. La versión interna no pasa por aquí.
- **Guías y noticias**: cada archivo de `web/contenido/` es una página. La primera línea lleva título, descripción, fecha y fuentes. El mapa del sitio se genera solo.

#### Poner en marcha el aviso de la beta

En este orden. La web va la última porque ya manda los datos nuevos.

1. **Buzón.** En DonDominio, crea el buzón `info@adjudio.es`. Tiene que ser un buzón, no un alias.
2. **Base de datos.** En Supabase, SQL Editor, ejecuta una sola vez `supabase/migrations/20261226100000_beta_avisos.sql`. La web publicada sigue funcionando.
3. **Función.** `npx supabase functions deploy aviso-beta --no-verify-jwt --use-api`.
4. **Secreto.** En Supabase, Edge Functions › Secrets, crea `CORREO_CLAVE` con la contraseña del buzón. Si envía otro buzón, pon su dirección en `CORREO_USUARIO`. Hasta entonces los avisos esperan en la cola.
5. **Comprobación.** `/functions/v1/aviso-beta` tiene que responder `{"activo":true,"correo":true}`.
6. **Web.** Une la rama a `main`, apúntate con un correo tuyo y mira si llega el aviso. Si no llega: `select * from avisos_beta where enviado is null`.

### Conector para asistentes de IA (MCP)

Cada persona crea un enlace en el apartado MCP y lo pega en su asistente. La función `mcp` responde solo a consultas, comprueba la clave por su cuenta y admite 500 consultas al día por empresa.

- **Desplegar**: `node web/construye.js && node web/mcp.js` y después `npx supabase functions deploy mcp --no-verify-jwt --use-api`. Sin `--no-verify-jwt`, Supabase contesta 401 antes de llegar a la función y ningún asistente puede entrar. La migración es `20261224200000_mcp.sql`.
- **Comprobar**: `GET /functions/v1/mcp` tiene que dar 405. Es lo que mira la aplicación antes de ofrecer enlaces.
- **La clave va en la dirección** porque ChatGPT y Gemini no dejan poner claves en una cabecera. Las direcciones quedan en los registros de Supabase: no los compartas. Quien pueda, puede mandarla como `Authorization: Bearer lr_…`.
- **Dónde funciona** (revisado el 26/12/2026; cambia a menudo, y lo cuentan `web/mcp.html`, `web/productos.js` y `web/integraciones.js`):

| Asistente | Dónde | Plan | Fuente |
| --- | --- | --- | --- |
| Claude | Web, ordenador, móvil y Claude Code | Todos; el gratuito, un solo conector propio | [Ayuda de Claude](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp), [conectores](https://claude.com/docs/connectors/custom/add-unlisted) |
| ChatGPT, web | chatgpt.com, no en el móvil | Business, Enterprise y Edu. OpenAI no confirma Plus ni Pro | [Ayuda de OpenAI](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt), [guía](https://developers.openai.com/api/docs/guides/developer-mode) |
| ChatGPT, ordenador, y Codex | Ajustes, «MCP servers» | Plus, Pro, Business, Enterprise y Edu | [MCP](https://learn.chatgpt.com/docs/extend/mcp), [planes](https://learn.chatgpt.com/docs/pricing) |
| Aplicación de Gemini | Solo en Estados Unidos, en inglés y con cuenta personal | No dice si admite un enlace sin OAuth | [Ayuda de Gemini](https://support.google.com/gemini/answer/17209137?hl=en&co=GENIE.Platform%3DDesktop), [requisitos](https://developers.google.com/connected-apps/mcp/oauth) |
| Antigravity | Ordenador y línea de órdenes | También el gratuito, con cuenta personal | [MCP](https://antigravity.google/docs/mcp), [planes](https://antigravity.google/docs/plans) |
| Gemini Enterprise | Lo añade quien administra Google Cloud | No dice qué edición hace falta | [Google Cloud](https://docs.cloud.google.com/gemini/enterprise/docs/connectors/custom-mcp-server/set-up-custom-mcp-server) |

Admite las versiones del protocolo de 2025-03-26 a 2025-11-25. A un cliente que empiece con la de [2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) le contesta un 400 para que siga con una anterior.

### Radar de competidores

| Pieza | Qué hace |
| --- | --- |
| `carga/historico.py` | Con los ficheros abiertos de Licit (datos de PLACSP) prepara una ficha por empresa adjudicataria y un índice. Solo trabaja cuando la fuente cambia |
| `carga/contactos.py` | Correo, teléfono fijo, web y dirección de cada empresa, según los anuncios del diario oficial europeo |
| `carga/amplio.js` | Añade cada día las adjudicaciones nuevas, con los enlaces a sus actas |
| `web/sube.js` | Sube ambos a `datos/rivales/` en Supabase, a través de la función `carga` |
| `web/rival.js` y `web/rival.css` | Buscador, empresas seguidas y ficha. Si falta el histórico, enseña solo las adjudicaciones recientes |
| `web/compara.js` | Comparación de hasta tres empresas (`#competencia/NIF~NIF`) y estudio de un grupo (`#competencia/~estudio`) |
| `web/graficos.js` | Gráficos comunes: columnas, líneas, mapa, barras enfrentadas y tabla de color |
| `web/informe.js` | Contenido de las descargas de ficha, comparación y estudio |
| `web/pdf.js` y `web/excel.js` | Escriben los archivos en el navegador, sin programas externos |

- **Fechas**: el periodo elegido recorta la ficha, la comparación, el estudio y sus descargas. Lo que termina pronto se cuenta siempre con todo el histórico.
- **Estudio de un sector**: entran las empresas que tienen ese sector como principal. Puede faltar alguna que trabaje en él de forma secundaria, y el informe lo avisa.
- **Apuntes del equipo**: no salen en ninguna descarga.
- **Pérdidas**: son una deducción. Un organismo vuelve a sacar un contrato muy parecido y lo gana otra empresa.
- **Lo que no se suma**: acuerdos marco e importes que no cuadran con el presupuesto. Los autónomos no se incluyen.
- **Ofertas no ganadas**: solo salen en las actas. Se enlazan y no se descargan, porque el portal no admite lectura automática.
- **Quién es la empresa**: domicilio, capital, cargos y grupo son del Registro Mercantil (ficheros de Licit). Se enlaza por el nombre y solo si una única sociedad se llama así.
- **Datos personales**: de las personas solo se guarda nombre, cargo y fecha. Se descartan apoderados, socios particulares, correos con nombre de persona y móviles. La página de privacidad lo explica.
- **Al cambiar lo que lleva la ficha**: sube `VER` en `carga/historico.py` y se rehará aunque la fuente sea la misma.
- **Licencia**: Licit no indica con qué condiciones se pueden reutilizar sus ficheros. Falta pedirles permiso.

La página pública de integraciones sale de `web/integraciones.js`. Al activar HubSpot o Claude, quita ahí su `pronto`.

### Conexiones: Excel, HubSpot, Odoo y otras

Lo ve todo el equipo; solo lo cambia quien creó la cuenta. Al pulsar «Me interesa», la oportunidad se crea en el CRM; al cambiar de etapa, se actualiza esa misma.

| Pieza | Qué hace |
| --- | --- |
| `web/excel.js` | Hace el `.xlsx` en el navegador. No necesita servidor: funciona en cuanto se publica la web |
| `supabase/migrations/20261225130000_conexiones.sql` | Detecta cada cambio de etapa, lo pone en cola y avisa a la función. Decide qué datos salen (`datos_oportunidad`), los reintentos y los permisos |
| `supabase/functions/conexiones/` | `hubspot.ts` y `odoo.ts` hablan con cada CRM, `red.ts` decide a qué direcciones se puede ir e `index.ts` reparte los envíos y firma los webhooks |
| `supabase/functions/api/` | Consulta de solo lectura con la clave de cada empresa: `GET /functions/v1/api/oportunidades` |
| `web/conexiones.html` y `web/conexiones.js` | El apartado y el botón de la ficha |
| `web/logos.js` | Los logotipos de cada plataforma, dentro de la web (trazos de Simple Icons, CC0; las marcas son de sus dueños) |

- **Sin duplicados**: `enlaces_crm` guarda qué ficha del CRM es cada oportunidad. Si falta (un envío cortado, una conexión nueva), se busca por la línea «Identificador de Adjudio» antes de crear.
- **Lo corregido a mano se respeta**: al actualizar solo van la etapa y lo que ha cambiado en el anuncio.
- **Reintentos**: 1 minuto, 5, 30, 2 horas y 12 horas. Si el CRM retira el permiso, la cola espera hasta que alguien vuelva a conectar.
- **Direcciones**: solo https públicas en el puerto habitual. Se mira a qué servidor llevan antes de cada envío y no se siguen redirecciones.
- **Permisos y claves**: en `conexiones_privado`, que nadie con sesión puede leer. Al desconectar se borran, y el de HubSpot además se anula allí.
- **Webhooks**: `X-Adjudio-Firma: t=HORA,v1=HMAC`, con HMAC-SHA256 de `HORA.CUERPO` y la clave de firma de la conexión.
- **Topes por empresa**: un HubSpot, un Odoo, 5 webhooks, 5 claves, 1.000 envíos y 2.000 consultas al día. El registro se guarda 30 días.

**Odoo.** Odoo Online solo permite conexiones en el plan Personalizado; ni el gratuito ni el Estándar. Con Odoo.sh o servidor propio vale desde Odoo 15, con dirección https pública. La API se elige sola: JSON-2 desde Odoo 19 y JSON-RPC en las anteriores (Odoo la retirará en la 22). La clave de API puede caducar a los pocos meses; la pantalla avisa y pide otra.

#### Ponerlo en marcha

1. **Base de datos.** En Supabase, abre SQL Editor, pega el archivo de la migración y ejecútalo una sola vez. Activa `pg_net` y `pg_cron`.
2. **Funciones.** Con la sesión de Supabase iniciada (`npx supabase login`), ejecuta `npx supabase functions deploy conexiones --no-verify-jwt --use-api` y lo mismo con `api`. Usan `SITIO`, que ya existe y tiene que ser la dirección de `web/config.json`.
3. **Comprobación.** `/functions/v1/conexiones` tiene que responder `{"activo":true,"hubspot":false}`.
4. **Web.** Une la rama a `main`. La pestaña solo aparece si la función y las tablas responden. HubSpot sale como «Próximamente» hasta el apartado siguiente.
5. **Prueba real.** Conecta un Odoo o un Zapier, pulsa «Me interesa» en una licitación y mira «Últimos envíos». Si lo automático se queda «En espera», mira en SQL Editor `select status_code, error_msg from net._http_response order by id desc limit 5`: tiene que salir 202.

Para parar todos los envíos automáticos: `alter table public.docs disable trigger envia_etapa`.

#### Registrar la aplicación de HubSpot

Lo hace el dueño de la cuenta, una vez. Las claves no se escriben en el repositorio ni en un chat.

1. Entra en HubSpot con la cuenta que será dueña de la aplicación. En el ordenador: `npm install -g @hubspot/cli@latest` y `hs account auth`.
2. `hs project create`, fuera de este repositorio. Elige **App**, distribución **Marketplace**, autenticación **OAuth** y ninguna función extra.
3. En `src/app/app-hsmeta.json`, pon el nombre y el correo de soporte, y deja `auth` así. La dirección de vuelta es la de `sitio` en `web/config.json` más `/app/hubspot/`, con la barra final:

   ```json
   "auth": {
     "type": "oauth",
     "redirectUrls": ["SITIO/app/hubspot/"],
     "requiredScopes": ["oauth", "crm.objects.deals.read", "crm.objects.deals.write"],
     "optionalScopes": [],
     "conditionallyRequiredScopes": []
   }
   ```

4. `hs project upload`. En HubSpot, ve a Development › Projects › tu proyecto › la aplicación › **Auth**: ahí están el Client ID y el Client secret. Si HubSpot no admite `oauth` en la lista, quítalo: lo añade solo.
5. En Supabase, Edge Functions › Secrets, crea `HUBSPOT_CLIENT_ID` y `HUBSPOT_CLIENT_SECRET` y pega cada valor. El botón pasa solo de «Próximamente» a «Conectar».
6. Prueba primero con una cuenta de prueba de HubSpot: conectar, pulsar «Me interesa», cambiar de etapa y desconectar.

Antes de publicarla en el catálogo de HubSpot, la aplicación admite 25 cuentas de clientes y HubSpot avisa de que no está verificada. En cada cliente la tiene que aceptar un superadministrador o alguien con permiso para instalar aplicaciones.

**Si cambia la dirección de la web**: añade la nueva a `redirectUrls` y vuelve a subir el proyecto, cambia `sitio` en `web/config.json` (y pon la anterior en `antes`, para que lleve a la nueva), el secreto `SITIO` y las direcciones de Supabase Auth. Las conexiones hechas siguen funcionando.

## Pruebas

```
cd web && npm ci && npm run build && cd ../pruebas/local && npm ci && cd ../..   # solo la primera vez
node --test "pruebas/*.js"
python pruebas/test_enviar.py
python pruebas/test_placsp.py
python pruebas/test_contactos.py
python pruebas/test_organismos.py
python pruebas/test_eus.py          # con --real, descarga además los anuncios de verdad
```

Ejemplos de preguntas:

- ¿Qué licitaciones de telefonía o centralita admiten ofertas ahora mismo?
- ¿Qué contratos de ciberseguridad de otros proveedores terminan en los próximos 6 meses?
- ¿Quién ha ganado contratos de centralita en ayuntamientos desde 2024?

## Créditos

Límites de las comunidades del mapa: Instituto Geográfico Nacional, CC BY 4.0, simplificados.

## Límites conocidos

- Licit depende de su propia sincronización; la página muestra la fecha de la última.
- **Euskadi**: la API sin credencial se retira el 1 de abril de 2027. `carga/eus.py` ya sabe usar la nueva, pero falta la credencial:
  1. Regístrate en [el portal de claves de Open Data Euskadi](https://api.euskadi.eus/opendata-apikey) y pide una clave.
  2. En GitHub, Settings › Secrets and variables › Actions, crea `EUSKADI_CREDENCIAL` con la clave privada entera (o el token, si te dan uno) y `EUSKADI_CORREO` con el correo del registro. Si el portal indica un valor para `aud`, ponlo en `EUSKADI_AUD`.
  3. Lanza «Datos diarios» a mano. Si la credencial no vale, la carga sigue con la API actual y el trabajo «Euskadi necesita atención» sale en rojo.
  - El formato del token está tomado de la guía de Euskalmet, que usa el mismo portal: la de contrataciones no lo detalla. No se ha podido probar sin credencial.
- **Correos de organismos**: solo se publican los que se reconocen como de una oficina, un cargo o el propio organismo (`institucional`, en `carga/contactos.py`). Ante la duda, no se publican.
- Las fechas de vencimiento son estimaciones y no incluyen prórrogas.
- La vigencia de las certificaciones de Irontec hay que confirmarla antes de ofertar.
