# Componentes

- Tokens semánticos; sin colores, tamaños ni espaciados sueltos.
- Documenta cuándo usar cada componente y sus estados: carga, vacío, error y desconectado.
- Tipos estrictos si el stack lo permite; lint y CI que fallen ante usos incorrectos.
- Buen contraste, texto ampliable y controles de 44×44 px como mínimo.

## Empieza aquí

Viven en `src/ui` y se importan siempre de `src/ui/index.ts`. Por dentro usan React Aria, que resuelve toques, teclado y lector de pantalla. Las propiedades de cada uno están en su código, con sus tipos.

**¿Qué necesito?**

| Para… | Usa | No uses |
|---|---|---|
| La acción principal de la pantalla | `Button kind="main"`, una como mucho | Dos principales |
| Otra acción | `Button`; `kind="quiet"` si es secundaria | Un enlace |
| Detener la cinta | `StopButton` | Un `Button` rojo |
| Elegir una de 2 a 6 opciones | `Segmented` | Un desplegable |
| Encender o apagar algo | `Switch` | Dos botones |
| Subir o bajar un valor | `Stepper`; `size="s"` si no es caminando, `words` si es una palabra | Un deslizador |
| Una lista | `Rows` con `Row`; con `onPress`, lleva a otro sitio | Tarjetas |
| Algo que no hace falta ver siempre | `Fold` | Una pantalla nueva |
| Cifras sueltas | `Facts` | Una tabla |
| Una cifra protagonista | `Figure` | Un título |
| Cuánto se lleva de un total | `Meter` | Una gráfica |
| Un valor por día, con un objetivo | `Columns` con `mark` | Otra columna |
| Un entreno de un vistazo | `Profile` con `Legend` | Solo el color |
| Que una gráfica se pueda tocar | `Pickable` alrededor y `Detail` debajo | Un aviso flotante |
| Un valor por día | `Columns` | Una tarta |
| Una ruta | `Ridge`, y `Track` si hay recorrido | |
| El terreno, al caminar | `Ground` | Un panel |
| Avisar de algo | `Notice` | Una ventana emergente |
| Colocar cosas | `Shell`, `Page`, `Sides`, `Section`, `Stack`, `Inline`, `Equal` | CSS en la pantalla |

## Estados

| Estado | Cómo se enseña | Dónde se ve |
|---|---|---|
| **Carga** | `Button busy`: no admite otra pulsación. El texto dice qué hace: «Entrando…», «Leyendo…» | Cuenta, añadir GPX |
| **Vacío** | `Empty`: qué habrá aquí y cómo conseguirlo. Un dato suelto que falta es «–», nunca 0 | Datos sin sesiones, pasos sin cinta |
| **Error** | `Result`, junto a lo que lo causó; `Notice tone="alert"` si pone en riesgo los datos | GPX que no vale, sin espacio |
| **Desconectado** | `StopButton state="far"` sigue en su sitio y dice que no llega. `Figure old` pone en gris el último dato. `Ground` o `Notice` con `tone="danger"` piden usar el mando | Entreno y todas las pestañas |
| **No disponible** | `disabled`: se ve apagado | Subir de 6 km/h |

## Con más detalle

### Parar

Es el único rojo. Actúa con un toque corto, como todo, y avisa si no ha contado: [ADR-0016](adr/0016-toque-corto.md). No se desactiva nunca: `ready`, `stopping` (admite insistir) y `far`. Por qué: [ADR-0011](adr/0011-entreno-sin-saltos.md).

### El suelo

Su caja mide siempre lo mismo, con sitio para la cuesta máxima. `tone="effort"` se inclina con `inc` y se tiñe con `zone`. `raised` y `danger` van en llano, porque no se sabe cómo está la cinta o no importa.

### Las zonas de esfuerzo

Un elemento con `data-zone="easy"`, `mid` o `hard` tiene su color en `--zone`. Siempre lleva al lado el nombre o una altura.

### Hacer uno nuevo

1. Comprueba que no vale ninguno de los que hay.
2. Escribe su prueba: papel, nombre, estados y teclado.
3. Carpeta propia en `src/ui`, con su `.module.css`. Solo tokens: Stylelint falla ante un valor suelto.
4. Nada de cintas ni de datos: todo le llega por propiedades. ESLint falla si importa un servicio.
5. Expórtalo en `index.ts` y añádelo a la tabla de arriba.

### Qué vigila cada herramienta

| Error | Quién lo para |
|---|---|
| Un color, tamaño o tiempo suelto | Stylelint |
| `style` con valores, o saltarse `src/ui` | ESLint |
| Una variante o un estado que no existe | TypeScript |
| Poco contraste, o un token o una clase que no existe | `src/ui/tokens.test.ts` |
| Un control de menos de 44 px o un texto que no cabe | `tests/layout.test.js` |
| Que estas reglas dejen de funcionar | `tests/rules.test.js` |
