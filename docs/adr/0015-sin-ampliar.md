# ADR-0015: La página no se puede ampliar

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Decisión

Se quita el zoom con los dedos y con dos toques: `touch-action` en `html` y `maximum-scale` en la etiqueta `viewport`. Los campos de texto no bajan de 16 px, porque Safari amplía solo al entrar en uno más pequeño.

## Lo que se pierde

Quien necesite la letra más grande ya no puede ampliar con los dedos. Le quedan el tamaño de texto del navegador y el zoom de accesibilidad del teléfono. Con la letra un 30 % mayor todo sigue cabiendo, y hay pruebas que lo vigilan. Con el doble de tamaño algunos textos se pisan: se acepta, porque el dueño usa el tamaño estándar.
