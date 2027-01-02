# ADR-0018: Entrar sin contraseña, con clave de acceso

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

La contraseña está guardada en el iPhone. Para entrar desde el ordenador hay que copiarla a mano. Se pidió entrar leyendo un QR.

## Decisión

Se puede entrar con una **clave de acceso** (passkey), además de con la contraseña. Se crea una vez, ya dentro de la cuenta, y la guarda el iPhone en Contraseñas. En el iPhone se entra con Face ID. En otro aparato, el navegador enseña un QR y se lee con el iPhone.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Clave de acceso** | El QR lo pone el navegador; la clave privada no sale del teléfono; no sirve en una web falsa; sin dependencias | En Supabase está en beta; hay que activarla a mano; puede no ir en Bluefy |
| QR propio que pase la sesión de un aparato a otro | Valdría en cualquier navegador | Cifrado y caducidad propios; si te engañan para leer un QR ajeno, entregas tu cuenta |
| Poner la contraseña en un QR | Fácil | Quien vea la pantalla o la foto tiene la contraseña |

## Consecuencias

- **Hay que activarlo en Supabase** antes de usarlo: [desarrollo.md](../desarrollo.md#claves-de-acceso). Sin activar, la app lo dice y se entra con la contraseña.
- La clave vale para `mancuemar15.github.io`. Si cambia la dirección de la web, hay que crear otra.
- Ese dominio lo comparten todas las webs de la misma cuenta de GitHub Pages: no publiques ahí código que no sea tuyo.
- Las llamadas siguen el código oficial de [`@supabase/auth-js`](https://www.npmjs.com/package/@supabase/auth-js) 2.121.0. Al ser beta pueden cambiar; la contraseña sigue valiendo siempre.
