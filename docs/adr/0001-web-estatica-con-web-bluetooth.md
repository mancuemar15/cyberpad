# ADR-0001: Web estática que habla con la cinta por Web Bluetooth

**Estado:** Aceptada. **Fecha:** 2026, escrita en enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

La cinta UREVO CyberPad for Office usa FTMS, el estándar de Bluetooth para máquinas de fitness. Hace falta una app para iPhone y ordenador sin pagar ni publicar en tiendas.

## Decisión

Una web estática en GitHub Pages que se conecta con Web Bluetooth. En iPhone se abre con Bluefy; en ordenador, con Chrome o Edge.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Web con Web Bluetooth** | Una sola base de código, gratis, se actualiza al abrir | Safari no lo admite: en iPhone obliga a usar Bluefy |
| App nativa de iOS | Bluetooth completo y en segundo plano | Cuenta de desarrollador y otra app para el ordenador |
| Servidor propio entre medias | Nada en el navegador | El Bluetooth lo tiene el teléfono, no un servidor |

## Consecuencias

- Con el móvil bloqueado no se puede controlar la cinta. La web mantiene la pantalla encendida y avisa.
- La cinta solo admite una conexión: la app de Urevo tiene que estar cerrada.
- Detalles de la conexión: [bluetooth.md](../bluetooth.md).
