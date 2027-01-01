# Estilo

- Sobrio, claro, atrevido y elegante: base neutra, un acento intenso, color vivo en datos y zonas de esfuerzo, mucho espacio y tipografía cuidada.
- Modo claro y oscuro.
- Referencias: [Apple Fitness](https://github.com/Meliwat/awesome-ios-design-md/blob/main/design-md/fitness/apple-fitness), Strava para rutas (misma galería), Apple HIG e [Impeccable](https://impeccable.style).
- No copies marca, paleta ni fuentes.

## Lo esencial

- **Una idea:** un instrumento que se lee andando. La pantalla calla y habla el dato.
- **Un gesto propio, el suelo:** la parte baja del entreno es el terreno. Se inclina lo mismo que la cinta y su línea se tiñe del esfuerzo. Se entiende sin leer. Lo demás es convencional a propósito.
- **Un verde.** Más intenso, más esfuerzo. El **rojo** es solo para Parar y el peligro.
- **Una letra,** Archivo, que se ensancha en las cifras y los títulos.
- **Nada se mueve** mientras caminas.

Los valores están en [`src/styles/tokens.css`](src/styles/tokens.css) y solo ahí. Los componentes, en [docs/components.md](docs/components.md).

## Color

Cada color tiene un trabajo. Ninguno decora.

| Papel | Claro | Oscuro | Para qué |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#0B0F0D` | Fondo |
| `raised` | `#F0F5F1` | `#16201A` | Lo que va sobre el fondo. Separa por tono, sin sombras |
| `ink` | `#0C0E12` | `#F5F6F8` | Texto y cifras |
| `soft` | `#565B66` | `#A7ADBA` | Texto de apoyo y datos viejos |
| `line` | `#D6DFD8` | `#26332B` | Líneas finas |
| `control` | `#7C828F` | `#6F7685` | Borde de campos y botones |
| `accent` | `#12613C` | `#4FB67F` | La acción principal y lo encendido. Una por pantalla |
| `accent-text` | `#12613C` | `#7FD6A5` | El acento cuando es texto o línea |
| `stop` | `#C8102E` | `#D91E36` | **Solo Parar y peligro** |
| `zone-easy` | `#86C29C` | `#2C6B4A` | Esfuerzo suave, menos de 3,6 MET |
| `zone-mid` | `#2E9B63` | `#4FB67F` | Esfuerzo medio, hasta 5,7 MET |
| `zone-hard` | `#0F5A38` | `#A8EBC4` | Esfuerzo fuerte |

- **Las zonas son datos:** nunca van en botones ni en adornos. Como superficie van en un velo del 15 %.
- **El color nunca va solo:** cada zona lleva su nombre, y en las gráficas, además, su altura. Es un solo tono que cambia de intensidad, así que no depende de distinguir colores.
- **En una ruta**, el color es el esfuerzo que pide cada cuesta andando a 4 km/h: hasta 2 %, de 3 a 8 % y más de 8 %.

## Letra

**Archivo**, una sola familia variable, libre (OFL) y alojada en la app.

| Token | Tamaño | Peso | Ancho | Papel |
|---|---|---|---|---|
| Cifra del entreno | Según la pantalla | 700 | 120 % | Velocidad, cuesta y tiempo |
| `f-l`, `f-m`, `f-s` | 3,25 / 2 / 1,375 rem | 650 a 700 | 110 a 116 % | Las demás cifras |
| `t-title` | 2,375 rem | 700 | 116 % | Lo principal de la pantalla |
| `t-screen` | 1,5 rem | 700 | 116 % | Nombre de la pestaña |
| `t-heading` | 1,25 rem | 650 | 110 % | Sección |
| `t-body`, `t-strong` | 1,0625 rem | 400, 600 | 100 % | Texto y botones |
| `t-small` | 0,9375 rem | 450 | 100 % | Apoyo |
| `t-mini` | 0,8125 rem | 550 | 100 % | Nombres de las pestañas y valores de las columnas |

Siempre en `rem`, para que crezcan con el texto del sistema. Las cifras, de ancho fijo, para que no bailen.

## Espacio y forma

- **Escala de 4:** `s1` 4, `s2` 8, `s3` 12, `s4` 16, `s5` 24, `s6` 32, `s7` 48, `s8` 64 px. Junto lo que va junto; mucho aire entre grupos.
- **Margen lateral** de 20 px, 48 en escritorio. El suelo y los mapas llegan de borde a borde en el móvil. Las gráficas que se tocan, no: el dedo tiene que llegar a la primera y a la última barra.
- **Radios:** 4 en gráficas, 14 en controles, 22 en paneles.
- Sin sombras, sin cristal, sin degradados y sin tarjetas dentro de tarjetas.
- **Lo que se pulsa:** 44 px como mínimo. Al caminar, 60, y 72 los mandos. **Parar, 88 y a todo el ancho;** 80 si la pantalla es baja.

## Movimiento

Solo uno con intención: el suelo se inclina en 0,9 s cuando cambia la cuesta. Lo demás, 0,16 s o nada. Con **Reducir movimiento**, nada se anima.

## Voz

Frases cortas y de tú. Un botón dice lo que hace. Un error dice qué pasa y qué hacer.
