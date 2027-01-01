# CyberPad

Web para caminar con la cinta **UREVO CyberPad for Office** desde el móvil o el ordenador, sin la app oficial. Lee y controla la cinta por Bluetooth, propone un entreno cada día y tiene un modo para caminar mientras se trabaja.

**Abrir:** https://mancuemar15.github.io/cyberpad/

Es un proyecto personal. No tiene relación con UREVO.

## Para qué sirve

- **Saber qué hacer hoy sin pensarlo.** La pestaña Hoy propone una sesión de un plan de 4 semanas y la ajusta según cómo te haya ido.
- **Hacer subidas reales.** O Cebreiro, Alpe d'Huez y Lagos de Covadonga por etapas, con su pendiente medida, además de tres retos.
- **Hacer tus propias rutas.** Añades un GPX de Wikiloc, Strava, Garmin o Komoot y se convierte en etapas con su desnivel real.
- **Caminar trabajando.** Ritmos lentos para programar con IA, revisar código o estar en una llamada, a velocidad fija, con cuestas que suben y bajan y sin voz.
- **Ver lo que cuenta.** Velocidad, distancia, subida acumulada, pasos y calorías estimadas.
- **Tener tus datos en cualquier aparato.** Entras con correo y contraseña y todo está en tu base de datos.

## Estado

| Parte | Estado |
|---|---|
| Conectar y leer la ficha | Hecho y comprobado con la cinta real, desde un iPhone |
| Plan, rutas, modo trabajar y vista previa | Hecho |
| Controlar la cinta: parar, pausar, arrancar, velocidad e inclinación | Hecho y funcionando con la cinta real |
| Cambios automáticos en entrenos y rutas | Hecho. Probado con una cinta simulada, pendiente de una sesión real completa |
| Rutas propias desde un GPX | Hecho. Probado con recorridos de senderismo reales |
| Instalable y sin internet | Hecho. Probado en Chromium de escritorio |
| Cuenta y base de datos | Hecho. Probado con un Postgres real y una API de Supabase simulada, pendiente del proyecto de verdad |

## Cómo se usa

1. Enciende la cinta y cierra la app de Urevo. La cinta solo admite una conexión a la vez.
2. Abre la web en un navegador con Bluetooth:

   | Aparato | Navegador |
   |---|---|
   | iPhone o iPad | [Bluefy](https://apps.apple.com/app/id1492822055). Safari, Chrome, Firefox y Brave no tienen Bluetooth web en iOS |
   | Android | Chrome o Edge |
   | Windows o Mac | Chrome o Edge |

3. Pulsa **Conectar** y elige la cinta, que suele anunciarse como `URTM051`.
4. Pulsa **Empezar**, arranca la cinta con dos toques en **Arrancar** y sigue lo que indique la pantalla. Con **Cambios automáticos**, la cinta ajusta sola cada tramo.

Si recargas la página a mitad de una sesión, la sesión sigue donde estaba y la web intenta reconectar sola. Si el navegador no lo permite, pulsa **Conectar**.

Chrome y Edge de escritorio olvidan la cinta al recargar. Para que se reconecte sola, abre `chrome://flags/#enable-web-bluetooth-new-permissions-backend`, elige **Enabled**, reinicia el navegador y conecta una vez. Es una opción experimental de Chrome.

En el ordenador la ventana puede quedar tapada o minimizada: los cambios automáticos siguen llegando mientras la cinta envíe datos y el equipo no entre en suspensión. En el móvil, no bloquees la pantalla ni cambies de app.

También funciona sin conectar: el cronómetro y los avisos van igual, y la distancia y las calorías se calculan con lo previsto en cada tramo.

La web funciona en una sola pestaña a la vez. Si la abres en otra, esa espera a que cierres la primera o a que pulses **Usarla aquí**.

### Instalarla

Se puede instalar como una aplicación, con su icono y su ventana. También abre sin internet.

| Aparato | Cómo |
|---|---|
| Android, Windows o Mac | En **Ajustes, Instalar**, o en el menú de Chrome o Edge |
| iPhone o iPad | En Safari, **Compartir, Añadir a pantalla de inicio**. Sirve para ver el plan y las sesiones, no para la cinta |

En el iPhone la cinta solo se conecta desde Bluefy, porque una aplicación instalada usa Safari, que no tiene Bluetooth. Ahí **Conectar** copia la dirección para pegarla en Bluefy.

### Tu cuenta

En **Ajustes, Tu cuenta** se entra con correo y contraseña. Desde ese momento todo se guarda en la base de datos: sesiones, totales por día, plan, peso y preferencias. Al entrar en otro aparato aparece todo.

Se sube al abrir la web, al volver a ella, al conectar y desconectar la cinta, al terminar una sesión, unos segundos después de cambiar un ajuste y cada 10 minutos mientras caminas. En el aparato queda una copia de trabajo: sin internet se puede seguir caminando y se sube después.

- **La sesión en marcha** no pasa a otro aparato hasta que se termina y se valora.
- **Salir** borra la copia del aparato, pero solo si ya está todo subido.
- **Sin entrar** la web funciona igual y los datos se quedan en ese aparato.

### Tus rutas

En **Rutas, Añadir ruta GPX**. En la web de Wikiloc, el archivo sale de **Descargar**, con tu cuenta y en formato GPX. CyberPad no se conecta a Wikiloc ni te pide su contraseña.

De cada ruta se ve el perfil de altitud y el recorrido, con la etapa elegida resaltada. Las rutas se guardan en tu cuenta, no en este repositorio.

- **Las bajadas** van en llano, porque la cinta no baja de 0 %. En las rutas de ida y vuelta o circulares conviene quitarlas con el botón **Bajadas**.
- **Lo que pasa del 14 %** se queda en 14 %.
- **Las etapas** duran unos 45 minutos a ritmo firme, más el calentamiento y la vuelta a la calma.

### Tus sesiones

En **Hoy, Mis sesiones** está cada sesión terminada con su duración, distancia, subida, pasos, calorías y cómo fue. Desde esta versión se guarda también la hora de inicio y cada cambio de velocidad y cuesta. Sin cinta conectada se apunta lo previsto, y así se indica.

**Descargar para Excel o Numbers** saca todas en un archivo CSV. En el iPhone lo comparte o, si el navegador no deja, lo copia.

Caminar conectado sin pulsar **Empezar** solo suma al total del día.

### Pestañas

| Pestaña | Qué hace |
|---|---|
| **Hoy** | La sesión que toca. Dentro, la vista previa, el resto del plan, tus sesiones una a una y los totales por día |
| **Rutas** | Tus rutas, subidas reales por etapas y retos |
| **Trabajar** | Tarea, recorrido de cuestas, cuesta máxima y duración |
| **Ajustes** | Peso, avisos, cuenta, pegar un entreno, copia de los datos, ficha de la cinta y demo |

## Cómo decide los entrenos

- **Intensidad.** Se estima con la ecuación de caminar del ACSM: `VO2 = 0,1·v + 1,8·v·pendiente + 3,5`, con `v` en m/min. Dividido entre 3,5 da los MET. Es menos precisa por debajo de 3 km/h.
- **Plan.** Cinco sesiones por semana: Base, Cuestas de fuerza, Paseo activo, Intervalos 3+3 y Ruta larga. La carga sube tres semanas y baja la cuarta.
- **Ajuste.** Al terminar se responde fácil, en su punto o muy duro. Eso sube o baja un punto la inclinación de las próximas sesiones, entre -3 y +2. Son reglas fijas, no IA.
- **Avance.** Con menos de la mitad de la sesión, el plan no avanza. Una ruta o un reto vale por la sesión dura o larga que tocaba. Treinta minutos trabajando valen por el Paseo activo.
- **Trabajar.** La velocidad es fija según la tarea, para poder teclear, y lo que cambia es la cuesta. Hay cinco recorridos (olas, colinas, escalones, repechos y pirámide): cada día toca uno y **Otro recorrido** lo cambia. La cuesta máxima es 6, 10 o 14 %, y se reduce al revisar a fondo o en llamadas. En las bajadas nunca se queda en llano, para que la sesión no se haga floja. Aquí los cambios automáticos vienen activados y se eligen aparte de los del plan.
- **Ritmo de las rutas.** La ruta fija los kilómetros y las cuestas; el ritmo fija el esfuerzo, y de ahí sale la velocidad en cada tramo:

  | Ritmo | Esfuerzo | Tope en llano | Al 6 % | Al 10 % | Al 14 % | Al hablar |
  |---|---|---|---|---|---|---|
  | Paseo | 4 MET | 4,0 km/h | 3,0 | 2,2 | 2,0 | Conversación normal |
  | Firme | 5 MET | 4,8 km/h | 4,0 | 3,0 | 2,4 | Frases completas, sin poder cantar |
  | Fuerte | 6 MET | 5,5 km/h | 5,0 | 3,7 | 3,0 | Frases cortas |

  Son más o menos el 46, 58 y 70 % de la capacidad máxima de un adulto medio de 30 a 59 años en Estados Unidos. Hablar empieza a costar hacia el 63 %, de media, y lo que se aguanta de 40 a 60 minutos ronda el 76 %. Varía mucho de una persona a otra: **Esfuerzo**, dentro de cada ruta, sube o baja los tres ritmos de medio en medio MET, sin tocar el llano. Los estudios se consultaron en resúmenes, no en los artículos completos, y ninguno ha probado esta tabla.
- **Rutas GPX.** Un GPS falla varios metros en altitud, así que se suaviza en unos 100 m y se juntan los trozos de pendiente parecida hasta que cada tramo cuenta al menos 3 m de diferencia. Los saltos de más de 1 km sin datos no cuentan. La subida suele salir menor que la que marca la web de origen si esa no suaviza.
- **Calorías.** `MET · 3,5 · kg / 200` por minuto. Son totales, incluyen el gasto en reposo.
- **Subida.** Distancia por el seno del ángulo. Equivale al desnivel positivo de una ruta.

Límites que nunca se superan: 1 a 6 km/h y 0 a 14 %, o los que declare la cinta si son más estrechos.

## Entrenos a medida

En Ajustes se puede pegar un entreno en este formato. Sirve cualquier texto que contenga el JSON.

```json
{"n": "Nombre", "why": "Para qué sirve", "t": [[5, 3, 0], [4, 5.5, 8], [3, 2.5, 0]]}
```

Cada tramo es `[minutos, km/h, % de inclinación]`. Máximo, 80 tramos y 2 horas. Los valores fuera de los límites se recortan.

Para pedírselo a una IA:

> Diseña un entreno de 40 minutos para una cinta de caminar de 1 a 6 km/h y de 0 a 14 % de inclinación. Incluye calentamiento y vuelta a la calma. Devuelve solo este JSON: {"n": nombre, "why": objetivo, "t": [[minutos, km/h, % entero], ...]}

## Cómo está hecho

| Carpeta | Contenido |
|---|---|
| `index.html`, `css`, `js` | La web, sin dependencias |
| `sw.js`, `manifest.webmanifest`, `icons` | Lo que la hace instalable |
| `supabase/migrations` | La base de datos |
| `tests` | Las pruebas |
| `build.js` | Lo junta todo en un archivo, en `dist`, que es lo que se publica |

El código está repartido así:

| Archivo | Contenido |
|---|---|
| `bluetooth.js` | Conexión, `decode()` de cada mensaje, ficha y reconexión |
| `control.js` | Órdenes a la cinta: `order()` manda y espera respuesta, `halt()` para, `start()` arranca y `want()` lleva la banda a una velocidad y una cuesta |
| `plan.js` | Lógica pura, sin tocar la página: sesiones, rutas, MET, calorías y `parse()` |
| `gpx.js`, `routes.js` | Rutas propias: `toRoute()` limpia el recorrido, `stages()` lo divide en etapas y `drawOwn()` dibuja el perfil |
| `workout.js` | Sesión en marcha: `tick()` la lleva y `showSum()` enseña el resultado |
| `days.js` | `ledger()` suma lo nuevo de cada mensaje a los totales del día |
| `store.js` | `clean()` valida todo lo que llega de fuera, `keep()` guarda y `claim()` evita que haya dos pestañas a la vez |
| `account.js` | Cuenta y base de datos: `ticket()` mantiene la sesión abierta, `sync()` sube lo nuevo y baja lo que falta, y `merge()` lo junta con lo de aquí |
| `screen.js`, `header.js` | `drawPage()` dibuja la pestaña actual y `draw()` la cabecera |
| `sessions.js`, `copy.js`, `demo.js`, `install.js` | Lista y CSV, copias, demo e instalación |
| `state.js` | Lo que cambia y comparten varios archivos |
| `base.js`, `main.js` | Utilidades y arranque |

### Trabajar en ella

Hace falta Node 22. `npm install`, y después:

- `npx playwright install chromium` descarga el navegador de las pruebas. Solo la primera vez.
- `npm test` la empaqueta y pasa todas las pruebas, en menos de un minuto.
- `npm run build` solo la empaqueta.

Las pruebas usan un navegador de verdad, una cinta simulada que obedece órdenes y un Postgres incrustado con las migraciones del repositorio. `tests/control.test.js` comprueba las reglas de seguridad: si cambias `control.js`, `bluetooth.js` o `workout.js`, añade ahí el caso nuevo.

### Cambios habituales

- **Añadir una ruta:** una entrada en `ROUTES` con un `id` nuevo y `k: [[km, pendiente media], ...]`. La velocidad se calcula sola según el ritmo elegido. Usa pendientes medidas y cita la fuente en `why`.
- **Cambiar una sesión del plan:** `SESSIONS`. El orden importa, porque el avance se guarda por posición.
- **Añadir una tarea de trabajo:** `DESK`, con velocidad, minutos por tramo y parte de la cuesta máxima.
- **Añadir un recorrido de trabajo:** `SHAPES`, una función que da entre 0 y 1 para cada tramo.
- **Otra cinta FTMS:** ajusta `LIMIT` y, si hace falta, `FILTERS`.

### Reglas para no romper nada

- Los identificadores Bluetooth van como texto completo. Bluefy no acepta números.
- Toda operación Bluetooth pasa por `inLine()`, de una en una.
- Ninguna orden se manda fuera de `order()`. Las reglas de seguridad de más abajo dependen de ello.
- Los ajustes viven en `localStorage`, en la clave `cyberpad.plan`. Si cambias su forma, conserva los datos ya guardados.
- Todo dato que se lea de fuera pasa por `clean()`. Un campo nuevo que no esté en `VALID`, o en `SESSION` si es de una sesión, se pierde al recargar.
- Lo que cambie en `me.log`, en `me.routes` o en los días hay que apuntarlo con `mark()`. Si no, no se sube.
- Lo que aún se puede descartar no se sube: en la base de datos los totales por día solo crecen.
- Repetir una subida no debe cambiar nada: si se pierde la respuesta, el aparato la manda otra vez.
- Otro aparato no puede cambiar las preferencias mientras hay una sesión en marcha. Podría activar los cambios automáticos con alguien encima.
- `sw.js` no debe guardar nada de la base de datos ni borrar almacenes que no empiecen por `cyberpad-`: el dominio se comparte con otras webs. Si cambias la lista de archivos, sube el número de `CACHE`.
- Los cambios en la base de datos van en un archivo nuevo de `supabase/migrations`. Los que ya están aplicados no se tocan.
- La sesión de la cuenta va aparte, en `cyberpad.cuenta`, y no entra en las copias. La contraseña no se guarda.

### Publicar

GitHub pasa las pruebas en cada PR. Al fusionar en `main` las repite y, solo si pasan todas, publica la web. Lo hace `.github/workflows/publicar.yml`, y necesita que en **Settings, Pages** la opción **Source** esté en **GitHub Actions**.

Si el proyecto de Supabase está conectado al repositorio, aplica las migraciones nuevas al fusionar.

### Preparar la base de datos

1. Crea un proyecto en [Supabase](https://supabase.com), con la Data API activada.
2. En **Settings, Integrations**, conecta este repositorio, con `main` como rama de producción y **Deploy to production** activado. Otra opción es pegar los archivos de `supabase/migrations` en el **SQL Editor** y ejecutarlos.
3. En **Authentication, Users**, crea tu usuario con **Auto Confirm**. En **Sign In / Providers**, desactiva que se registren usuarios nuevos.
4. Pon en `DB`, dentro de `js/account.js`, la dirección del proyecto y la clave **publishable**. Es pública por diseño. La clave secreta no se pone nunca.

Todo va en el esquema `cyberpad`, así que también cabe en un proyecto que tenga otras cosas.

## Bluetooth

La cinta usa **FTMS** (Fitness Machine Service, `0x1826`), el estándar para máquinas de fitness.

| Característica | Uso |
|---|---|
| `2ACD` Treadmill Data | Datos en directo, alrededor de un mensaje por segundo |
| `2ACC` Feature | Funciones que ofrece |
| `2AD4` y `2AD5` | Rangos de velocidad e inclinación |
| `2AD9` Control Point | Órdenes. Responde `80`, la orden y el resultado (`01` es correcto) |

Órdenes de `2AD9`. Están confirmadas por otro proyecto en una SpaceWalk 5L con el mismo firmware y las mismas funciones que esta cinta:

| Bytes | Orden |
|---|---|
| `00` | Pedir el control |
| `07` | Iniciar |
| `08 01` / `08 02` | Parar / pausar |
| `02` + velocidad | uint16 little-endian, en 0,01 km/h. `02 2C 01` son 3,0 km/h |
| `03` + inclinación | int16 little-endian, en 0,1 % |

Ficha de la cinta real:

```
Modelo: URTM051
Firmware: V90.08.15
Funciones (2acc): 5c 16 00 00 03 00 00 00
Velocidad: 1,0 a 6,0 km/h, pasos de 0,1
Inclinación: 0,0 a 14,0 %, pasos de 1,0
Servicios: 1826, 180a, fff0, fee0
```

Hay además dos canales propios de Urevo, `FFF0` y `FEE0`. La web no escribe nada en ellos. Solo harían falta si los pasos no llegan por FTMS.

## Datos guardados

### En la base de datos

| Tabla | Contenido |
|---|---|
| `cyberpad.sesiones` | Una fila por sesión: cuándo, en qué aparato, qué, duración, km, subida, pasos, kcal, cómo fue y cada cambio de ritmo |
| `cyberpad.dias` | Todo lo caminado cada día en cada aparato, con sesión o sin ella. Ya incluye las sesiones |
| `cyberpad.ajustes` | Plan, peso, preferencias y contadores de la cinta. Vale el cambio más reciente de cada uno |
| `cyberpad.rutas` | Tus rutas: nombre, km, subida y, en `datos`, los tramos y el recorrido |
| `cyberpad.aparatos` | Nombre de cada aparato |

Por ejemplo, para ver los kilómetros por mes en el **SQL Editor**:

```sql
select date_trunc('month', guardada)::date as mes, count(*) as sesiones, round(sum(km)::numeric, 1) as km
from cyberpad.sesiones group by 1 order by 1;
```

La web solo llama a la función `cyberpad_sincronizar()`, que recibe lo nuevo y devuelve lo que ese aparato no ha visto. Corregir una fila a mano en el panel llega a los aparatos; borrarla no la quita de los que ya la tienen.

### En el aparato

La copia de trabajo está en `localStorage`, clave `cyberpad.plan`:

| Campo | Contenido |
|---|---|
| `log` | Sesiones terminadas. Los campos están en `SESSION` |
| `routes` | Rutas propias. Sin `v`, la ruta está quitada |
| `days`, `far` | Totales por día de este aparato y de los demás. En pantalla se suma todo |
| `belt` | Últimos contadores vistos de la cinta |
| `run` | Sesión en marcha, para recuperarla al recargar |
| `out`, `rev`, `origin` | Lo pendiente de subir, hasta dónde se ha bajado y de qué base de datos |
| `dev`, `names` | Identificador de este aparato y nombre de cada uno |
| `at` y resto | Plan, peso y preferencias, con la hora de su último cambio |

Si lo guardado no se puede leer, se aparta en `cyberpad.plan.roto` y se avisa.

### Los contadores de la cinta

La cinta pone sus contadores a cero al pararse, así que la web no los muestra tal cual. `ledger()` compara cada mensaje con `belt` y suma la diferencia al día. Si la banda siguió en marcha durante una recarga o un corte, al volver se suma también lo que faltaba. Una sesión hecha sin cinta conectada se apunta con lo previsto en cada tramo.

Si pasas la cinta de un aparato a otro sin pararla, el segundo sigue contando desde donde lo dejó el primero. Para eso los dos necesitan internet en ese momento; si no, los minutos anteriores se cuentan dos veces.

En Ajustes también se pueden copiar los datos y pegarlos en el mismo cuadro que los entrenos. La copia se suma a lo que haya.

## Privacidad

Si entras con tu cuenta, tus datos se guardan en tu proyecto de Supabase. Cada usuario solo puede leer y escribir sus propias filas. Si no entras, no salen del navegador. No hay analítica, y aparte de eso lo único externo que se carga son las fuentes de Google Fonts.

El navegador recuerda que has entrado, pero no la contraseña. Todas las webs publicadas en el mismo `usuario.github.io` comparten almacenamiento y podrían leer esa sesión. En un aparato que no sea tuyo, pulsa **Salir** al terminar.

## Seguridad

- Ten siempre el mando a mano. Si se corta el Bluetooth, la cinta puede seguir en marcha.
- La pausa automática no es inmediata. Para la cinta antes de bajarte.
- Baja el ritmo o para si te mareas, te duele el pecho o te falta el aire más de lo normal, y consúltalo con un médico.
- Prueba cada novedad sin nadie encima.

Lo que garantiza el código, y no debe perderse al cambiarlo:

- **Parar adelanta a todo**: anula las órdenes en espera, insiste hasta tres veces y se fía de la velocidad que marca la cinta, no de su respuesta. Si no obedece, lo avisa.
- **Nunca arranca sola.** Arrancar pide siempre dos toques seguidos.
- **No manda velocidad ni inclinación con la banda quieta** ni con datos de hace más de 3,5 segundos.
- **Cambia la velocidad en pasos de 0,5 km/h como máximo.**
- **Respeta el mando**: en automático manda una vez por tramo y no corrige lo que cambies a mano.
- **Tras un corte de Bluetooth no repite nada**: solo vuelve a pedir el control.

## Pendiente

- [x] Conectar con la cinta real y guardar su ficha
- [x] Probar el control con la cinta real
- [ ] Completar un entreno con cambios automáticos
- [ ] Comprobar si los pasos llegan por FTMS
- [ ] Entrar con la base de datos real en dos aparatos, uno de ellos con Bluefy

## Fuentes

- Protocolo: [spacewalk](https://github.com/jonny2352/spacewalk), [treadspan](https://github.com/blak3r/treadspan), [walking-pad](https://github.com/dadjeibaah/walking-pad) y [ha-urevo-treadmill](https://github.com/koneho-ai/ha-urevo-treadmill). Se consultaron para entender la cinta; el código de aquí está escrito aparte.
- FTMS en este modelo: [ficha de la CyberPad for Office](https://www.urevo.com/products/urevo-cyberpad-for-office-smart-treadmill)
- Ritmo de las rutas: [umbral ventilatorio, FRIEND 2020](https://www.sciencedirect.com/science/article/abs/pii/S001236921934379X), [máximo esfuerzo sostenible, 2013](https://journals.lww.com/acsm-msse/Fulltext/2013/06000/Determination_of_Maximal_Lactate_Steady_State_in.26.aspx), [velocidad elegida en cinta, Malatesta 2017](https://pubmed.ncbi.nlm.nih.gov/28687953/) y [Compendio de Actividades Físicas 2024](https://pacompendium.com/walking/)
- Intervalos 3+3: [Nemoto y otros, 2007](https://pubmed.ncbi.nlm.nih.gov/17605959/)
- Caminar trabajando: [Larson y otros, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4398464/)
- Alpe d'Huez: [pendiente por kilómetro](https://www.swi-cycling.com/climbs/alpe-dhuez-le-bourg-doisans)
- Lagos de Covadonga: [carteles de pendiente de la carretera](https://www.wikiloc.com/cycling-trails/los-lagos-de-covadonga-2017-17873001)
- O Cebreiro: [desnivel por tramos](https://www.caminodesantiagoreservas.com/es/actualidad/noticias/la-subida-al-o-cebreiro-camino-frances). El reparto dentro de cada tramo es aproximado
