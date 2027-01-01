# ADR-0004: Desarrollar y probar solo con una cinta simulada

**Estado:** Aceptada. **Fecha:** 2026, escrita en enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

Una orden equivocada a una cinta de verdad puede hacer daño a alguien.

## Decisión

`sim/cinta.js` sustituye a `navigator.bluetooth`. La web no sabe que habla con ella y ninguna orden sale del navegador. Las pruebas y el desarrollo usan solo esto.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Simular el Bluetooth del navegador** | Prueba todo el código real, hasta los bytes | Hay que mantenerla igual a la cinta |
| Simular las funciones de la app | Más corta | No comprueba lo que de verdad se envía |
| Probar con la cinta | Fiel | Peligroso y no se puede automatizar |

## Consecuencias

- No se publica, y una prueba lo comprueba.
- Lo que dependa del iPhone o de la cinta real hay que probarlo a mano. Cómo usarla: [bluetooth.md](../bluetooth.md#el-simulador).
