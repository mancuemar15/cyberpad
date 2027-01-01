# ADR-0002: Supabase como base de datos, con copia en el aparato

**Estado:** Aceptada. **Fecha:** 2026, escrita en enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

Las sesiones tienen que estar en varios aparatos y no perderse si se borra el navegador. A la vez, caminar no puede depender de tener internet.

## Decisión

Todo se guarda en Supabase (Postgres), con correo y contraseña. El aparato trabaja con una copia en `localStorage` y sube y baja solo lo que cambia. Juntar los datos lo hace una función de la base de datos.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Supabase** | Postgres, cuentas y reglas por usuario ya hechas; migraciones desde GitHub | Un servicio externo; se pausa si no se usa |
| Archivo en GitHub | Sin servicio nuevo | Exige una clave con permiso de escritura en cada aparato |
| Solo en el aparato | Lo más simple | No se comparte y se puede perder |

## Consecuencias

- La clave que va en el código es la pública (`publishable`). Protegen las reglas de cada tabla, no la clave.
- El formato guardado es un contrato: solo se amplía, y con pruebas. Está en [datos.md](../datos.md).
