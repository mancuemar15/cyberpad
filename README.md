# CyberPad

Web para caminar con la cinta **UREVO CyberPad for Office** desde el móvil o el ordenador, sin la app oficial. Lee y controla la cinta por Bluetooth, propone un entreno cada día y tiene un modo para caminar mientras se trabaja.

**Abrir:** https://mancuemar15.github.io/cyberpad/

Es un proyecto personal. No tiene relación con UREVO.

## Para qué sirve

- **Saber qué hacer hoy sin pensarlo.** La pestaña Hoy propone una sesión de un plan de 4 semanas y la ajusta según cómo te haya ido.
- **Hacer subidas reales.** O Cebreiro, Alpe d'Huez y Lagos de Covadonga por etapas, con su pendiente medida, además de tres retos.
- **Caminar trabajando.** Ritmos lentos para programar con IA, revisar código o estar en una llamada, a velocidad fija, con cuestas que suben y bajan y sin voz.
- **Ver lo que cuenta.** Velocidad, distancia, subida acumulada, pasos y calorías estimadas.

## Estado

| Parte | Estado |
|---|---|
| Conectar y leer la ficha | Hecho y comprobado con la cinta real, desde un iPhone |
| Plan, rutas, modo trabajar y vista previa | Hecho |
| Controlar la cinta: parar, pausar, arrancar, velocidad e inclinación | Hecho y funcionando con la cinta real |
| Cambios automáticos en entrenos y rutas | Hecho. Probado con una cinta simulada, pendiente de una sesión real completa |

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

### Pestañas

| Pestaña | Qué hace |
|---|---|
| **Hoy** | La sesión que toca. Dentro, la vista previa, el resto del plan y el historial por días |
| **Rutas** | Subidas reales por etapas y retos |
| **Trabajar** | Tarea, recorrido de cuestas, cuesta máxima y duración |
| **Ajustes** | Peso, avisos, pegar un entreno, copia de los datos, ficha de la cinta y demo |

## Cómo decide los entrenos

- **Intensidad.** Se estima con la ecuación de caminar del ACSM: `VO2 = 0,1·v + 1,8·v·pendiente + 3,5`, con `v` en m/min. Dividido entre 3,5 da los MET. Es menos precisa por debajo de 3 km/h.
- **Plan.** Cinco sesiones por semana: Base, Cuestas de fuerza, Paseo activo, Intervalos 3+3 y Ruta larga. La carga sube tres semanas y baja la cuarta.
- **Ajuste.** Al terminar se responde fácil, en su punto o muy duro. Eso sube o baja un punto la inclinación de las próximas sesiones, entre -3 y +2. Son reglas fijas, no IA.
- **Avance.** Con menos de la mitad de la sesión, el plan no avanza. Una ruta o un reto vale por la sesión dura o larga que tocaba. Treinta minutos trabajando valen por el Paseo activo.
- **Trabajar.** La velocidad es fija según la tarea, para poder teclear, y lo que cambia es la cuesta. Hay cinco recorridos (olas, colinas, escalones, repechos y pirámide): cada día toca uno y **Otro recorrido** lo cambia. La cuesta máxima es 6, 10 o 14 %, y se reduce al revisar a fondo o en llamadas. En las bajadas nunca se queda en llano, para que la sesión no se haga floja. Aquí los cambios automáticos vienen activados y se eligen aparte de los del plan.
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

Todo está en `index.html`: sin dependencias, sin compilación y sin servidor. `.nojekyll` evita que GitHub Pages lo procese.

El código va por bloques, señalados con comentarios:

| Bloque | Contenido |
|---|---|
| Bluetooth: identificadores | Servicios y filtros de búsqueda |
| Datos de la cinta | `decode()`: traduce cada mensaje |
| Pantalla y Conexión | Datos en directo, reconexión y ficha |
| Registro por días | `ledger()` suma lo nuevo de cada mensaje a los totales del día |
| Órdenes a la cinta | `order()` manda y espera respuesta, `halt()` para, `start()` arranca y `want()` lleva la banda a una velocidad y una cuesta |
| Demo | Fabrica mensajes falsos que pasan por `decode()` |
| Entrenos, entre `/*PLAN*/` y `/*FIN*/` | Lógica pura, sin tocar la página: sesiones, rutas, MET, calorías y `parse()` |
| Resto | `card2()` dibuja la pestaña actual y `tick()` lleva la sesión en marcha |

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
- Todo texto que venga de fuera se pinta con `textContent`.

### Publicar

Cada cambio en `main` se publica solo en GitHub Pages, en un minuto más o menos.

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

Todo está en `localStorage`, clave `cyberpad.plan`:

| Campo | Contenido |
|---|---|
| `days` | Totales por día: segundos, km, pasos, subida y kcal |
| `belt` | Últimos contadores vistos de la cinta |
| `run` | Sesión en marcha, para recuperarla al recargar |
| `log` | Sesiones terminadas y cómo fueron |
| Resto | Avance del plan, ajuste de dureza, peso y preferencias |

La cinta pone sus contadores a cero al pararse, así que la web no los muestra tal cual. `ledger()` compara cada mensaje con `belt` y suma la diferencia al día. Si la banda siguió en marcha durante una recarga o un corte, al volver se suma también lo que faltaba. Una sesión hecha sin cinta conectada se apunta con lo previsto en cada tramo.

En Ajustes se pueden copiar los datos y recuperarlos en otro aparato, pegándolos en el mismo cuadro que los entrenos.

## Privacidad

No hay servidor, cuentas ni analítica. El peso, el plan y el historial se guardan solo en el navegador, así que se pierden si se borran sus datos y no pasan solos de un aparato a otro. Lo único externo que se carga son las fuentes de Google Fonts.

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

## Fuentes

- Protocolo: [spacewalk](https://github.com/jonny2352/spacewalk), [treadspan](https://github.com/blak3r/treadspan), [walking-pad](https://github.com/dadjeibaah/walking-pad) y [ha-urevo-treadmill](https://github.com/koneho-ai/ha-urevo-treadmill). Se consultaron para entender la cinta; el código de aquí está escrito aparte.
- FTMS en este modelo: [ficha de la CyberPad for Office](https://www.urevo.com/products/urevo-cyberpad-for-office-smart-treadmill)
- Intervalos 3+3: [Nemoto y otros, 2007](https://pubmed.ncbi.nlm.nih.gov/17605959/)
- Caminar trabajando: [Larson y otros, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4398464/)
- Alpe d'Huez: [pendiente por kilómetro](https://www.swi-cycling.com/climbs/alpe-dhuez-le-bourg-doisans)
- Lagos de Covadonga: [carteles de pendiente de la carretera](https://www.wikiloc.com/cycling-trails/los-lagos-de-covadonga-2017-17873001)
- O Cebreiro: [desnivel por tramos](https://www.caminodesantiagoreservas.com/es/actualidad/noticias/la-subida-al-o-cebreiro-camino-frances). El reparto dentro de cada tramo es aproximado
