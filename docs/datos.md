# Tus datos

- **Si entras en tu cuenta**, todo se guarda en tu proyecto de Supabase. Solo tu usuario puede leerlo y escribirlo.
- **Si no entras**, no sale del navegador.
- **No hay analítica** ni se carga nada de terceros.
- **Nada se borra solo.** Al salir de la cuenta se quita la copia del aparato, y solo si ya está todo subido.

En un aparato que no sea tuyo, pulsa **Salir** al terminar. El navegador recuerda que has entrado, pero no la contraseña. Todas las webs de un mismo `usuario.github.io` comparten almacén y podrían leer esa sesión.

## Qué se guarda

### En la base de datos

| Tabla | Contenido |
|---|---|
| `cyberpad.sesiones` | Una fila por sesión: cuándo, en qué aparato, qué, duración, km, subida, pasos, kcal, kilos del chaleco, cómo fue y cada cambio de ritmo |
| `cyberpad.dias` | Todo lo caminado cada día en cada aparato, con sesión o sin ella. Ya incluye las sesiones |
| `cyberpad.ajustes` | Plan, peso, preferencias y contadores de la cinta. Vale el cambio más reciente de cada uno |
| `cyberpad.rutas` | Tus rutas: nombre, km, subida y, en `datos`, los tramos y el recorrido |
| `cyberpad.aparatos` | Nombre de cada aparato |

Por ejemplo, para ver los kilómetros por mes en el **SQL Editor**:

```sql
select date_trunc('month', guardada)::date as mes, count(*) as sesiones, round(sum(km)::numeric, 1) as km
from cyberpad.sesiones group by 1 order by 1;
```

La web solo llama a la función `cyberpad_sincronizar()`, que recibe lo nuevo y devuelve lo que ese aparato no ha visto. Corregir una fila a mano en el panel llega a los aparatos; borrarla no la quita de los que ya la tienen.

### En el aparato

La copia de trabajo está en `localStorage`, clave `cyberpad.plan`:

| Campo | Contenido |
|---|---|
| `log` | Sesiones terminadas. Los campos están en `Session`, en `src/domain/saved.ts` |
| `routes` | Rutas propias. Sin `v`, la ruta está quitada |
| `days`, `far` | Totales por día de este aparato y de los demás. En pantalla se suma todo |
| `belt` | Últimos contadores vistos de la cinta |
| `run` | Sesión en marcha, para recuperarla al recargar |
| `out`, `rev`, `origin` | Lo pendiente de subir, hasta dónde se ha bajado y de qué base de datos |
| `dev`, `names` | Identificador de este aparato y nombre de cada uno |
| `marks` | Fuerza en casa, con los kilos del chaleco, y rutas largas hechas fuera: `2027-01-08F7,2027-01-09L` |
| `trip` | Los viajes empezados y desde qué día cuentan: `teide@2027-01-05,sarria@2027-02-20`. El último es el de ahora |
| `at` y resto | Plan, peso y preferencias, con la hora de su último cambio |

Si lo guardado no se puede leer, se aparta en `cyberpad.plan.roto` y se avisa.

### Los contadores de la cinta

La cinta pone sus contadores a cero al pararse, así que la web no los muestra tal cual. `count()`, en `src/domain/days.ts`, compara cada mensaje con `belt` y suma la diferencia al día. Si la banda siguió en marcha durante una recarga o un corte, al volver se suma también lo que faltaba. Una sesión hecha sin cinta conectada se apunta con lo previsto en cada tramo.

Si pasas la cinta de un aparato a otro sin pararla, el segundo sigue contando desde donde lo dejó el primero. Para eso los dos necesitan internet en ese momento; si no, los minutos anteriores se cuentan dos veces.

## Cambiar lo que se guarda

El formato es un contrato con los datos que ya existen: **solo se amplía**.

- Todo lo que llega de fuera pasa por `clean()`, en `src/domain/saved.ts`. Un campo que no esté ahí se pierde al recargar.
- Solo escribe en el aparato `src/services/storage/save.ts`.
- Lo que cambie en las sesiones, las rutas o los días hay que apuntarlo con `mark()`. Si no, no se sube.
- Lo que aún se puede descartar no se sube: en la base de datos los totales por día solo crecen.
- Repetir una subida no debe cambiar nada: si se pierde la respuesta, el aparato la manda otra vez.
- Otro aparato no puede cambiar las preferencias mientras hay una sesión en marcha.
- Los cambios en la base de datos van en un archivo nuevo de `supabase/migrations`. Los aplicados no se tocan.

## Preparar la base de datos

1. Crea un proyecto en [Supabase](https://supabase.com), con la Data API activada.
2. En **Settings, Integrations**, conecta este repositorio, con `main` como rama de producción y **Deploy to production** activado. Otra opción es pegar los archivos de `supabase/migrations` en el **SQL Editor** y ejecutarlos.
3. En **Authentication, Users**, crea tu usuario con **Auto Confirm**. En **Sign In / Providers**, desactiva que se registren usuarios nuevos.
4. Pon en `DB`, dentro de `src/services/account/api.ts`, la dirección del proyecto y la clave **publishable**. Es pública por diseño. La clave secreta no se pone nunca.

Todo va en el esquema `cyberpad`, así que también cabe en un proyecto que tenga otras cosas.
