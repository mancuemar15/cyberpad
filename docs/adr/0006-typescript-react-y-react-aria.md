# ADR-0006: TypeScript, React y React Aria Components

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

El rediseño necesita componentes reutilizables con estados. La web era HTML con un `id` por elemento y módulos de JavaScript que cambiaban la página a mano: nada se podía reutilizar. El dueño pidió TypeScript, un framework y una librería de componentes.

## Decisión

**TypeScript estricto**, **React 19** y **React Aria Components** (Adobe), compilado con Vite. Los iconos son de Lucide.

## Opciones

| Librería de componentes | A favor | En contra |
|---|---|---|
| **React Aria Components** | Sin aspecto propio: encaja con el diseño aprobado. Toques, teclado y lector de pantalla muy probados, también en iOS | Pesa más que botones hechos a mano |
| Material UI, Mantine | Mucho hecho | Imponen su aspecto; habría que deshacerlo |
| shadcn/ui | La más popular en 2026. El código es tuyo | Trae su aspecto y exige Tailwind: habría que rehacer los estilos |
| Base UI | Sin aspecto propio. Es la base de shadcn/ui desde [julio de 2026](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default) | Más nueva. La segunda opción si React Aria falla |
| Radix | Sin aspecto propio, muy usada | shadcn/ui la ha dejado como alternativa |

De shadcn/ui se toma la idea: los componentes viven en el proyecto, en `src/ui`, sobre una librería sin aspecto. La popularidad sale de comparativas de blogs, no de una encuesta.

Frente a React se miraron Svelte y Preact. Pesan menos, pero no tienen una librería de este nivel.

## Consecuencias

- La descarga crece de 38 a 142 KB comprimidos, letra aparte. La compilación falla si `index.html` pasa de 700 KB.
- TypeScript se queda en la 6.0 hasta que `typescript-eslint` admita la 7.
- Las pantallas no usan React Aria directamente: pasan por `src/ui`. Lo vigila ESLint.
