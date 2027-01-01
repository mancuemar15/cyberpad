# Conexión

- Web Bluetooth: Bluefy en iOS (requiere HTTPS); Chrome o Edge en ordenador. Avisa en pantalla si el navegador no es compatible.
- Documenta cómo conecta el código con la cinta.
- Contempla pantalla encendida, bloqueo del móvil, cambio de app y reconexión.
- Documenta cómo usar el simulador.

## Cómo conecta el código

La cinta (UREVO CyberPad for Office, `URTM051`) usa **FTMS**, el estándar de Bluetooth para máquinas de fitness. Los códigos y la ficha están en el [README](../README.md#bluetooth).

1. **Conectar** llama a `connect()`, en `js/bluetooth.js`. El navegador enseña su lista y el usuario elige. Sin ese toque no hay conexión posible.
2. `open()` abre la conexión, se suscribe a los datos (`2ACD`, más o menos uno por segundo) y llama a `takeControl()`, que pide el control y escucha las respuestas (`2AD9`). Conectar no mueve la banda.
3. Cada mensaje pasa por `packet()`, que lo traduce con `decode()`, lo suma al día con `ledger()` y redibuja.
4. Las órdenes salen solo de `js/control.js`. Van de una en una por `inLine()` y todas pasan por `order()`. Parar se adelanta a las demás.

## Qué pasa cuando algo se interrumpe

| Caso | Qué hace la web | Límite |
|---|---|---|
| Pantalla encendida | La mantiene con `wakeLock` o, en Bluefy, con `setScreenDimEnabled`. Lo vuelve a pedir al volver a la página | Si el sistema lo niega (batería baja), la pantalla se apaga |
| Bloqueo del móvil o cambio de app | iOS puede congelar la página. Al volver, suma lo que la banda avanzó mirando sus contadores | Mientras está congelada no llegan ni avisos ni cambios automáticos, y **no se puede parar desde el móvil** |
| Corte de Bluetooth | `dropped()` avisa y reintenta hasta 20 veces. Al volver solo pide el control: no repite ninguna orden | La cinta puede seguir en marcha. Hay que usar sus mandos |
| Recarga a mitad de sesión | La sesión se recupera. Si el navegador recuerda la cinta, `again()` reconecta sola | Bluefy y Chrome de escritorio pueden olvidarla: hay que pulsar **Conectar** |
| Datos viejos, más de 3,5 s sin mensajes | No se manda velocidad ni cuesta | Parar se manda igualmente |
| Navegador sin Web Bluetooth | `whyNot()` lo explica y dice qué navegador usar | En iPhone, solo Bluefy |

## El simulador

`sim/cinta.js` sustituye a `navigator.bluetooth`, así que la web cree que habla con la cinta y **ninguna orden sale del navegador**. Es el único modo de probar cambios.

- **Para trabajar:** `npm run sim` y abrir `http://localhost:5173/?datos`. El panel de la esquina simula el mando, corta el Bluetooth, hace que la cinta no obedezca o congela los datos, y enseña las últimas órdenes recibidas. La base de datos de verdad está bloqueada.
- **En las pruebas:** `device(estado, { belt: true })`, de `tests/apoyo.js`, y `window.belt` para manejarla.
- **Capturas:** `node sim/capturas.js <carpeta>` fotografía todas las pantallas y estados, en iPhone y escritorio, en claro y oscuro.

El simulador no se publica: `build.js` no lo incluye y una prueba lo comprueba.
