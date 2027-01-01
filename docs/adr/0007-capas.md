# ADR-0007: Tres capas: dominio, servicios e interfaz

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

En la versión anterior, el archivo que mandaba órdenes a la cinta también cambiaba botones. Para probar una regla hacía falta un navegador.

## Decisión

Cada capa solo conoce a las de abajo:

```
src/
  domain/    Cálculo puro: entrenos, rutas, esfuerzo, fechas. Sin navegador.
  services/  Lo que habla con fuera: cinta, sesión en marcha, guardado, cuenta.
  ui/        Componentes reutilizables. No saben nada de cintas.
  screens/   Pantallas: unen servicios y componentes.
```

**Las órdenes a la cinta salen solo de `services/belt/control.ts`.**

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Por capas** | Lo peligroso queda aislado y se prueba sin pantalla | Más archivos |
| Por funciones (entreno, rutas, datos) | Cada cosa junta | Casi todas comparten la cinta y los datos |

## Consecuencias

- ESLint falla si una capa importa de otra de más arriba.
- Cambiar una pantalla no puede cambiar una orden.
