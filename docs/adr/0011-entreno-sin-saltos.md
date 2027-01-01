# ADR-0011: En el entreno no se mueve nada y Parar actúa al tocar

**Estado:** Aceptada, salvo cuándo actúa Parar, que cambia en [ADR-0016](0016-toque-corto.md). **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

Se mira caminando, a un metro y con el cuerpo en movimiento. En la versión anterior, los botones cambiaban de sitio y Parar desaparecía al perder la conexión.

## Decisión

- Cada pieza tiene un tamaño fijo que no depende de lo que ponga. Solo cambian los números y la inclinación del suelo.
- **Parar está siempre**, en el mismo sitio, y actúa al apoyar el dedo, sin esperar a levantarlo ni pedir confirmación.
- Velocidad y cuesta quedan detrás de **Ajustar** en el móvil, y actúan al levantar el dedo.
- Un cambio programado se avisa en pantalla 10 segundos antes.

## Opciones

| Opción para Parar | A favor | En contra |
|---|---|---|
| **Al apoyar el dedo** | Funciona aunque el dedo resbale | Un roce detiene la cinta: es el lado seguro |
| Al levantarlo | Lo habitual | Si el dedo se desplaza, no para |

## Consecuencias

- Una prueba mide cada pieza en todos los momentos y tamaños, y falla si algo se mueve.
- Un texto nuevo en esta pantalla tiene que caber en una línea de móvil.
