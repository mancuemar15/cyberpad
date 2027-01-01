# Conexión

- Web Bluetooth: Bluefy en iOS (requiere HTTPS); Chrome o Edge en ordenador. Avisa en pantalla si el navegador no es compatible.
- Documenta cómo conecta el código con la cinta.
- Contempla pantalla encendida, bloqueo del móvil, cambio de app y reconexión.
- Documenta cómo usar el simulador.

## Cómo conecta el código

La cinta (UREVO CyberPad for Office, `URTM051`) usa **FTMS**, el estándar de Bluetooth para máquinas de fitness. Todo está en `src/services/belt`:

1. **Conectar** llama a `connect()`, en `connection.ts`. El navegador enseña su lista y el usuario elige. Sin ese toque no hay conexión posible.
2. `open()` abre la conexión, se suscribe a los datos y llama a `takeControl()`, que pide el control y escucha las respuestas. Conectar no mueve la banda.
3. Cada mensaje pasa por `packet()`, que lo traduce con `decode()` y lo suma al día con `ledger()`.
4. Las órdenes salen solo de `control.ts`. Van de una en una por `inLine()` y todas pasan por `order()`. Parar se adelanta a las demás.

## Qué pasa cuando algo se interrumpe

| Caso | Qué hace la web | Límite |
|---|---|---|
| Pantalla encendida | La mantiene con `wakeLock` o, en Bluefy, con `setScreenDimEnabled`. Lo vuelve a pedir al volver a la página | Si el sistema lo niega (batería baja), la pantalla se apaga |
| Bloqueo del móvil o cambio de app | iOS puede congelar la página. Al volver, suma lo que la banda avanzó mirando sus contadores | Mientras está congelada no llegan ni avisos ni cambios automáticos, y **no se puede parar desde el móvil** |
| Corte de Bluetooth | `dropped()` avisa y reintenta hasta 20 veces. Al volver solo pide el control: no repite ninguna orden | La cinta puede seguir en marcha. Hay que usar sus mandos |
| Recarga a mitad de sesión | La sesión se recupera. Si el navegador recuerda la cinta, `again()` reconecta sola | Bluefy y Chrome de escritorio pueden olvidarla: hay que pulsar **Conectar** |
| Datos viejos, más de 3,5 s sin mensajes | No se manda velocidad ni cuesta. A los 6 s, las cifras se ponen grises | Parar se manda igualmente |
| Navegador sin Web Bluetooth | `whyNot()` lo explica y dice qué navegador usar | En iPhone, solo Bluefy |

## El simulador

`sim/cinta.js` sustituye a `navigator.bluetooth`, así que la web cree que habla con la cinta y **ninguna orden sale del navegador**. Es el único modo de probar cambios.

- **Para trabajar:** `npm run sim` y abrir `http://localhost:5173/?datos`. El panel de la esquina simula el mando, corta el Bluetooth, hace que la cinta no obedezca o congela los datos. La base de datos de verdad está bloqueada.
- **En las pruebas:** `world()`, de `src/services/testing.ts`, o `device(estado, { belt: true })`, de `tests/apoyo.js`. Se maneja con `window.belt`.
- **Capturas:** `npm run build && node sim/capturas.js <carpeta>` fotografía todas las pantallas y estados.

El simulador no se publica, y una prueba lo comprueba.

## El protocolo

| Característica de `1826` | Uso |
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

Estos bytes están en `src/domain/ftms.ts` y no se cambian. Los identificadores van siempre como texto completo: Bluefy no acepta números.

Otros proyectos que ayudaron a entenderlo; el código de aquí está escrito aparte:

- Protocolo: [spacewalk](https://github.com/jonny2352/spacewalk), [treadspan](https://github.com/blak3r/treadspan), [walking-pad](https://github.com/dadjeibaah/walking-pad) y [ha-urevo-treadmill](https://github.com/koneho-ai/ha-urevo-treadmill). Se consultaron para entender la cinta; el código de aquí está escrito aparte.
- FTMS en este modelo: [ficha de la CyberPad for Office](https://www.urevo.com/products/urevo-cyberpad-for-office-smart-treadmill)
