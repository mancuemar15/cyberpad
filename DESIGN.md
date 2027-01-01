# Estilo

- Sobrio, claro, atrevido y elegante: base neutra, un acento intenso, color vivo en datos y zonas de esfuerzo, mucho espacio y tipografía cuidada.
- Modo claro y oscuro.
- Referencias: [Apple Fitness](https://github.com/Meliwat/awesome-ios-design-md/blob/main/design-md/fitness/apple-fitness), Strava para rutas (misma galería), Apple HIG e [Impeccable](https://impeccable.style).
- No copies marca, paleta ni fuentes.

## Idea

Un instrumento que se lee andando. La pantalla calla y habla el dato: cifras enormes, fondo neutro y un solo gesto propio, **el suelo**. Mientras caminas, la parte baja de la pantalla es el terreno: se inclina con el ángulo real de la cinta y se tiñe del esfuerzo que estás haciendo. Se entiende sin leer.

Lo demás es convencional a propósito. Los controles son los que ya conoces; el carácter lo ponen la letra, el color y el suelo.

## Color

Cada color tiene un trabajo. Ninguno decora.

| Papel | Claro | Oscuro | Para qué |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#0B0D11` | Fondo |
| `raised` | `#F3F4F6` | `#171A21` | Lo que va sobre el fondo. Separa por tono, sin sombras |
| `ink` | `#0C0E12` | `#F5F6F8` | Texto y cifras |
| `soft` | `#565B66` | `#A7ADBA` | Texto de apoyo |
| `line` | `#D9DCE2` | `#2A2F3A` | Líneas finas entre filas |
| `control` | `#858B98` | `#6F7685` | Borde de campos y botones |
| `accent` | `#1B3BFF` | `#3D57FF` | La acción principal y lo que está elegido. Uno por pantalla |
| `accent-text` | `#1B3BFF` | `#8EA2FF` | El acento cuando es texto o línea |
| `stop` | `#C8102E` | `#D91E36` | **Solo Parar y peligro** |
| `zone-easy` | `#00A48F` | igual | Esfuerzo suave, menos de 3,6 MET |
| `zone-mid` | `#EDB100` | igual | Esfuerzo medio, hasta 5,7 MET |
| `zone-hard` | `#EE5F12` | igual | Esfuerzo fuerte |

- Las zonas son datos: nunca van en botones ni en adornos. Encima llevan siempre `zone-ink` (`#0C0E12`), en los dos modos.
- En el perfil de una ruta, el color es el esfuerzo que pide cada cuesta andando a 4 km/h: hasta 2 %, de 3 a 8 % y más de 8 %.
- El color nunca va solo: cada zona lleva su nombre, y en las gráficas, además, su altura.
- Las tres zonas se distinguen con daltonismo (separación mínima de 13 en OKLab; el mínimo aceptable es 8).

## Letra

**Archivo**, una sola familia variable, libre (OFL) y alojada en la app. El ancho hace de segunda voz: las cifras y los títulos van expandidos; el texto, normal.

| Papel | Tamaño | Peso | Ancho |
|---|---|---|---|
| `figure-xl` Velocidad al caminar | De lado a lado, según la pantalla | 700 | 120 % |
| `figure-l` Cuesta y tiempo | 3 a 4 rem | 700 | 115 % |
| `figure-m` Datos de una fila | 1,5 rem | 650 | 110 % |
| `title` Lo principal de la pantalla | 2,375 rem | 700 | 115 % |
| `screen` Nombre de la pestaña | 1,5 rem | 700 | 115 % |
| `heading` Sección | 1,25 rem | 650 | 110 % |
| `body` Texto | 1,0625 rem | 400 | 100 % |
| `small` Apoyo | 0,9375 rem | 450 | 100 % |
| `mini` Solo los nombres de las pestañas | 0,8125 rem | 550 | 100 % |

Siempre en `rem`, para que crezcan con el texto del sistema. Las cifras, de ancho fijo, para que no bailen.

## Espacio y forma

- Escala de 4: `1` 4, `2` 8, `3` 12, `4` 16, `5` 24, `6` 32, `7` 48, `8` 64 px. Junto lo que va junto; mucho aire entre grupos, y más encima de un título que debajo.
- Margen lateral de 20 px. El suelo, los perfiles y los mapas llegan de borde a borde.
- Radios: 4 en marcas de gráficas, 14 en controles, 22 en paneles.
- Sin sombras, sin cristal, sin degradados y sin tarjetas dentro de tarjetas.
- Controles de 48 px como mínimo. Al caminar, 72. **Parar, 88 y a todo el ancho.**

## Movimiento

Solo uno con intención: el suelo se inclina en 0,9 s cuando cambia la cuesta. Lo demás, 0,16 s o nada. Con **Reducir movimiento**, nada se anima.

## Voz

Frases cortas y de tú. Un botón dice lo que hace. Un error dice qué pasa y qué hacer.
