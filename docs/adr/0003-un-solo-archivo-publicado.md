# ADR-0003: Publicar la web en un solo archivo

**Estado:** Aceptada. **Fecha:** 2026, escrita en enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

GitHub Pages guarda los archivos 10 minutos en caché. Con varios archivos, el navegador puede mezclar los de dos versiones distintas, y esta web mueve una cinta.

## Decisión

La compilación mete el código y los estilos dentro de `index.html`. Aparte quedan solo los que no dependen de la versión: letra, iconos, manifiesto y `sw.js`.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Un solo archivo** | Cada versión llega entera o no llega | Un cambio pequeño descarga todo otra vez |
| Archivos con huella en el nombre | Mejor caché | La página antigua puede pedir archivos que ya no existen |

## Consecuencias

- Vite genera los archivos y un complemento propio, en `vite.config.ts`, los une. Son unas líneas: no compensa una dependencia.
- No se usa carga diferida de código.
