# ADR-0009: Estilos con tokens y CSS Modules

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

Los colores tenían nombre, pero los tamaños y espacios iban sueltos. Hacía falta que usar un valor suelto fuese un error, no un descuido.

## Decisión

Todos los valores están en `src/styles/tokens.css`, con nombres que dicen para qué sirven. Cada componente lleva su archivo `.module.css` y solo usa tokens.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Tokens y CSS Modules** | CSS normal, sin nombres que choquen, sin librería | Más archivos |
| Tailwind | Rápido de escribir | Las clases llenan el código y admiten valores sueltos |
| Estilos en JavaScript | Todo junto | Trabajo extra en cada dibujo |

## Consecuencias

- Stylelint falla ante un color, un tamaño o un espacio fuera de `tokens.css`.
- Una prueba calcula el contraste de cada pareja de colores, en claro y oscuro.
