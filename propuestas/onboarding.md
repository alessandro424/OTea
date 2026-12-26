# Primeros días en Adjudio: correos y medición

Propuesta del 26/12/2026. **Nada de esto está activado**: no se envía ningún correo y no se mide nada. Los efectos que se esperan son hipótesis, porque todavía no hay datos de uso.

## Antes de enviar el primero

1. **Falta con qué enviarlos.** La web solo manda los correos de acceso de Supabase (confirmar la cuenta y cambiar la contraseña). Para el resto hacen falta un servicio de envío y una tarea diaria en el servidor.
2. **Falta el titular.** `web/config.json` no tiene nombre, NIF, domicilio ni correo de contacto. Todos los correos los llevan al pie.
3. **El permiso no es el mismo para todos.** Quien se apuntó a la beta solo aceptó que le avisemos de la apertura. Los correos de ayuda (2 a 6) irían a quien ya tiene cuenta. Se puede pedir permiso al crear la cuenta con una casilla sin marcar: «Quiero recibir ayuda por correo durante los primeros días». Un profesional debería confirmar si hace falta para cada correo (Ley 34/2002, artículo 21).
4. **Hay que cambiar antes la página de privacidad** para decir qué correos se envían y cómo dejar de recibirlos.
5. **La prueba dura ahora 5 días.** El README ya avisa de que hay que cambiar `prueba_hasta` al abrir la beta. Con 5 días, los correos 5 y 6 llegarían a alguien que ya no puede entrar.

Reglas para todos: uno al día como mucho, un solo botón, se deja de escribir en cuanto la persona hace lo que el correo le propone y cada correo de ayuda lleva «No quiero más correos de ayuda» al pie.

## Los correos

Lo que va entre corchetes se rellena con datos reales. Si falta el dato, el correo no sale.

### 0. Apertura de la beta

**A quién**: a quien está en `lista_beta` y no tiene fecha en `avisada`. **Cuándo**: el día que se abra. **Se puede hoy**: a mano, desde un servicio de correo.

> **Asunto**: Ya puedes entrar en Adjudio
>
> Hola:
>
> Te apuntaste para saber cuándo abríamos. Ya está abierto.
>
> Respondes cuatro preguntas sobre tu empresa y ves qué contratos públicos encajan con ella, de los que admiten ofertas ahora.
>
> **[Crear mi cuenta]**
>
> Te escribimos porque te suscribiste a la beta. Es el único aviso que nos pediste: no te enviaremos más si no creas una cuenta.

### 1. Confirmar la cuenta

**A quién**: a quien acaba de crear la cuenta. **Cuándo**: al momento. **Se puede hoy**: sí, es la plantilla de confirmación de Supabase. Solo hay que pegar el texto.

> **Asunto**: Confirma tu correo para ver tus contratos
>
> Pulsa el botón para confirmar que este correo es tuyo. Después te haremos cuatro preguntas y verás los contratos que encajan con tu empresa.
>
> **[Confirmar mi correo]**
>
> Si no has creado una cuenta en Adjudio, no hagas nada.

### 2. Registro a medias

**A quién**: cuenta confirmada y sin empresa. **Cuándo**: al día siguiente, una sola vez.

> **Asunto**: Te faltan unas preguntas para ver tus contratos
>
> Creaste tu cuenta, pero aún no sabemos a qué se dedica tu empresa. Son cuatro preguntas: nombre, actividad, zona e importe.
>
> Si las dejaste a medias, abre este correo en el mismo ordenador o móvil y seguirás donde estabas.
>
> **[Seguir con mi registro]**

No dice cuántas quedan: las respuestas a medias se guardan en el navegador y el servidor no las conoce.

### 3. Tiene perfil y no ha solicitado ninguno

**A quién**: empresa con al menos un contrato que encaja y ninguno en el pipeline. **Cuándo**: al día siguiente de terminar el registro.

> **Asunto**: [Título del contrato]: [94] puntos para tu empresa
>
> De los contratos abiertos ahora, este es el que mejor encaja con lo que nos contaste:
>
> **[Título]**
> [Organismo] · [importe] sin IVA · se puede ofertar hasta el [fecha]
> [Es de limpieza, está en Andalucía y es de tu tamaño]
>
> Ábrelo y decide si te interesa. Si pulsas «Solicitar», pasa a tu tablero con una primera tarea. No se envía nada al organismo.
>
> **[Ver el contrato]**
>
> La puntuación es una estimación. Lo que vale es lo que dicen el anuncio y los pliegos.

La puntuación ya se calcula en el servidor para el conector MCP (`supabase/functions/mcp`), y serviría de base.

### 4. Ha solicitado el primero

**A quién**: a quien creó la empresa, si solicitó un contrato y sigue sin compañeros. **Cuándo**: tres días después del registro.

> **Asunto**: ¿Quién prepara la oferta contigo?
>
> Tienes «[Título]» en tu pipeline y se puede ofertar hasta el [fecha].
>
> Si alguien más de tu empresa va a ayudarte, invítale con un enlace. Veréis los mismos contratos, tareas y fechas. Caben hasta 10 personas.
>
> **[Invitar a mi equipo]**

No sale si quedan menos de tres días de plazo: entonces lo urgente es la oferta.

### 5. No ha vuelto

**A quién**: a quien no ha entrado desde el registro, si hay contratos nuevos que encajan. **Cuándo**: a los siete días. Si no hay ninguno nuevo, no se envía.

> **Asunto**: [6] contratos nuevos encajan con tu empresa
>
> Se han publicado desde tu última visita. Estos son los que más puntos tienen:
>
> [Hasta tres: puntos, título, organismo, importe y fecha límite]
>
> **[Ver los nuevos]**

Hoy no se guarda la última visita. Habría que apuntar el día, sin hora, y decirlo en la página de privacidad.

### 6. Ha vuelto varias veces

**A quién**: a quien ha entrado al menos tres días distintos. **Cuándo**: a los siete días. Necesita el mismo dato que el anterior.

> **Asunto**: ¿Qué te falta en Adjudio?
>
> Llevas una semana usándolo. ¿Qué has echado en falta o qué no has entendido?
>
> Responde a este correo con una frase. Lo lee una persona.

Solo se envía si alguien va a leer las respuestas.

**Por dónde empezar**: 0 y 1, que casi no necesitan trabajo. Después 2 y 3, que son los que más pueden ayudar a llegar al primer contrato.

## Qué habría que medir

Hoy no hay analítica, y la página de privacidad dice que no se usan herramientas de medición. Medir o no es decisión tuya.

**Medida principal al abrir**: de las empresas que terminan el registro, cuántas solicitan su primer contrato en los siete días siguientes.

### Se puede contar hoy en Supabase, sin instalar nada

| Paso | Cómo se cuenta |
| --- | --- |
| Confirma el correo | Cuentas confirmadas |
| Termina el registro | Empresas creadas, entre las cuentas confirmadas |
| Ve un perfil afinado | Empresas con la facturación, los certificados y la experiencia respondidos (`config/primeros`) |
| Solicita el primero | Empresas con algún contrato en el pipeline, y cuántos días tardan |
| Forma equipo | Empresas con más de una persona |

Se cuentan totales. No hace falta mirar qué hace cada persona. `config/primeros` guarda, para enseñar la lista de primeros pasos, si cada persona ha abierto un contrato y el pipeline; usarlo para estadísticas también hay que contarlo en la página de privacidad.

### Necesita un contador propio

| Suceso | Qué responde |
| --- | --- |
| `alta_paso_1` a `alta_paso_4` | ¿En qué pregunta se van? |
| `alta_error` | ¿Qué pregunta no se entiende? |
| `alta_resultado_si`, `alta_resultado_casi`, `alta_resultado_nada` | ¿Cuántos ven contratos que encajan al terminar? |
| `alta_amplia_zona`, `alta_amplia_importe` | ¿Sirven los botones para ver más? |
| `alta_afina_empieza`, `alta_afina_termina` | ¿Responden a las preguntas opcionales? |
| `hoy_pasos_cierra` | ¿Estorba la lista de primeros pasos? |

Sumas por día en el servidor propio, sin identificador, dirección IP ni cookies. Antes de encenderlo hay que cambiar `legal.html`.

### Mientras haya pocas empresas

Con menos de 100 registros, los porcentajes engañan. Es más útil ver a cinco personas de pymes hacer el registro y preguntarles al final: «¿Por qué crees que te sale este contrato?».

## Decidido: el importe máximo es el triple del que marca la empresa

Quien marcaba «Hasta 60.000 €» recibía como «encaja» contratos de hasta 3 millones, porque se suponía que podría ir con otra empresa. El 26/12/2026 se decidió limitarlo al triple (`criterios` en `web/perfil.js`). Quien dice que va siempre sola tiene como límite el importe que marca, igual que antes. Medido con los mismos anuncios, antes y después:

| Empresa | Marca | Límite ahora | Encajaban | Encajan ahora | De ellos, por encima del límite |
| --- | --- | --- | --- | --- | --- |
| Limpieza, Andalucía | Hasta 60.000 € | 180.000 € | 37 | 19 | 2 |
| Obras, Galicia | Hasta 60.000 € | 180.000 € | 41 | 16 | 0 |
| Jardinería, Madrid | Hasta 60.000 € | 180.000 € | 3 | 2 | 0 |
| Limpieza, Andalucía | Hasta 200.000 € | 600.000 € | 37 | 32 | 2 |
| Obras, Galicia | Hasta 200.000 € | 600.000 € | 41 | 33 | 0 |
| Jardinería, Madrid | Hasta 200.000 € | 600.000 € | 3 | 3 | 1 |

- Los que siguen por encima del límite están divididos en lotes: la empresa puede ir solo a uno. Es una regla anterior del motor (`app/motor.js`), que los admite hasta tres veces el límite, y no se ha tocado.
- Los que dejan de encajar no desaparecen: pasan a «revisar», con el motivo.
- Con las opciones de 3 millones o más no cambia nada.
- Las empresas ya creadas conservan su límite hasta que cambien o completen sus respuestas en el registro guiado. Entonces se recalcula, aunque lo hubieran ajustado a mano en «Criterios».
