# ADR-0016: Solo cuenta el toque corto y quieto

**Estado:** Aceptada. Sustituye a ADR-0011 en cuándo actúa Parar. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

En el móvil, apoyar el dedo en cualquier sitio y levantarlo lo pulsaba, también al ir a deslizar. Parar iba más allá: actuaba nada más tocarlo.

## Decisión

Un toque vale si dura como mucho **medio segundo** y el dedo se mueve menos de **16 px**. Es igual para todo lo que se pulsa, **Parar incluido**. Al pasarse de tiempo, el botón se suelta a la vista. El ratón, el teclado y el lector de pantalla no cambian.

Está en un solo sitio, `src/ui/tap.ts`. Los componentes no tienen que saberlo.

## Opciones para Parar

| Opción | A favor | En contra |
|---|---|---|
| **Toque corto, como lo demás** | No se para por un roce. Una sola regla | Si el dedo aprieta más de medio segundo o resbala, no para |
| Al apoyar el dedo (ADR-0011) | Funciona aunque resbale | Un roce detiene la cinta |

El dueño eligió la primera sabiendo que Parar quedaba incluido.

## Consecuencias

- **Un toque que no cuenta no falla en silencio:** el botón dice «No ha parado. Da un toque corto.» durante tres segundos.
- Para una emergencia, el mando físico de la cinta sigue siendo lo primero.
- Las gráficas se siguen pudiendo recorrer deslizando (`data-drag`), y en los campos de texto se puede mantener pulsado para pegar.
