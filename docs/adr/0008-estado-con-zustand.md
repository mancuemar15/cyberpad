# ADR-0008: Estado en stores de Zustand, fuera de React

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

La cinta manda datos y el cronómetro corre aunque la pantalla no se dibuje, por ejemplo con la ventana tapada. Ese estado no puede vivir dentro de los componentes.

## Decisión

Cuatro stores de Zustand en `services/`: cinta, sesión en marcha, datos guardados y navegación. Los servicios los cambian y las pantallas leen solo el trozo que usan.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Zustand** | 1 KB, funciona sin React, se prueba sin pantalla | Una dependencia más |
| Estado y contexto de React | Sin dependencias | Ata la cinta a que la pantalla esté montada |
| Redux Toolkit | Muy completo | Demasiado para cuatro stores |

## Consecuencias

- El estado no se modifica: se sustituye. Así React sabe qué ha cambiado.
- Lo que se guarda en el aparato se escribe desde un único sitio, `services/storage`.
