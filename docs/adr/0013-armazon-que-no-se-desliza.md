# ADR-0013: La página no se desliza, solo su contenido

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

En el iPhone, a pantalla completa, la barra de abajo se movía a veces. En la versión anterior se deslizaba la página entera por detrás de una barra fija. Al hacerlo, el navegador encoge sus propias barras, la página rebota y [WebKit desplaza unos píxeles lo que está anclado](https://bugs.webkit.org/show_bug.cgi?id=297779). En esa barra está **Parar**.

## Decisión

Un armazón del alto de la pantalla (`Shell`, en `src/ui/layout`) con dos filas: el contenido, que se desliza por dentro, y lo de abajo, que no está fijado sobre nada. La página nunca se desliza ni rebota.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Armazón con contenido deslizable** | La barra no puede moverse: no hay nada que la mueva | Las barras del navegador no se encogen solas al deslizar |
| Barra fija y corregir su posición con código | Cambio pequeño | Persigue el fallo en cada versión de iOS, y se vería el salto |
| Barra fija con `overscroll-behavior` | Una línea | Quita el rebote, pero no el resto |

## Consecuencias

- Abajo ya no hace falta medir cuánto ocupa la barra: el contenido tiene su propio hueco.
- Cada pantalla empieza por arriba al entrar en ella. Lo hace `visit`, en `services/nav`.
- Una prueba desliza el dedo en todas las pantallas y falla si la página se mueve. Es en Chromium: **en el iPhone hay que mirarlo a mano**.
