# ADR-0017: Qué toca hoy, con reglas fijas

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

El plan iba por orden: la siguiente sesión era la siguiente de la lista, fuera el día que fuera. Si fallaba un martes, todo se corría. Tampoco tenía en cuenta la fuerza en casa ni las rutas fuera.

## Decisión

La pestaña Hoy aconseja **una sesión y su motivo**, y debajo, **cuánto caminar trabajando** para llegar a 10.000 pasos. Lo deciden reglas fijas en `src/domain/coach.ts`. Solo aconseja: nada arranca solo y se puede hacer cualquier otra cosa.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Reglas fijas** | Inmediatas, sin internet, sin coste, sin enviar datos, y siempre explican por qué | No entienden lo que no esté previsto, como una molestia |
| IA | Entendería casos raros | Cuesta por uso, necesita servidor e internet, los datos salen de la app y el consejo no es repetible |
| Seguir por orden | Nada que hacer | No se adapta a la semana real |

## Las reglas

- **Dos días duros por semana, nunca seguidos.** Tocan martes y jueves. Si uno falla, pasa al siguiente día laborable posible. Lo que no cabe en la semana se suelta, sin deuda.
- **Lunes, Base. Entre días duros, fuerza en casa,** dos veces por semana. **Fin de semana, ruta larga,** en la cinta o fuera.
- **Cada semana de calendario usa una del plan.** La siguiente sube solo si la anterior salió bien: dos días duros, o uno y tres sesiones. Si no, se repite.
- **Una semana sin entrenar se compensa con rato, no con dureza.** Desde el miércoles propone 15 minutos más, y 30 en fin de semana. Tras más de dos semanas sin entrenar, 15 como mucho. También se puede pedir sin que lo proponga. En los días duros los minutos de más van suaves y al final; en la base y la ruta larga, al mismo ritmo.
- **Trabajando:** los minutos que faltan para 10.000 pasos, contando los del entreno de la tarde. En llano si toca día duro; si no, hasta el 6 %.
- **Chaleco:** en la fuerza, desde 6 kg y subiendo uno cada dos días iguales. En la cinta, Hoy dice si conviene y por qué: solo en un día duro en el que la cuesta ya no puede subir más, porque pesa lo que uno o dos puntos de cuesta: [un 7 % más de gasto con el 10 % del peso](https://pmc.ncbi.nlm.nih.gov/articles/PMC13451251/), en 13 personas y en llano.
- **Al elegir los kilos pregunta si ajustar la cuesta:** bajarla hasta que la sesión cueste lo mismo, con la fórmula de caminar y tu peso. Viene marcado lo recomendado: que sí, salvo si ese día toca chaleco, porque entonces el peso es lo que sube. Pregunta en cada sesión. En Trabajar y en las rutas la cuesta no cambia, porque la has elegido tú o es la del camino.

Dos días intensos y dos de fuerza salen de la [revisión de 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13927039/). El reparto por días, el umbral de una semana buena, los minutos de más y la subida del chaleco son criterio propio: nadie los ha probado.

## Consecuencias

- **No cambia el formato de lo guardado, solo se amplía:** un ajuste nuevo, `marks`, con lo que la cinta no puede saber, y `v` en cada sesión con chaleco. En la base de datos es una columna nueva y vacía, `chaleco_kg`.
- Lo hecho en la semana se lee del historial, así que vale igual en todos los aparatos.
- Las calorías cuentan el chaleco como peso que se mueve, sin sumarlo al gasto en reposo. Con el 10 % del peso y en llano salen entre un 6,6 y un 7,2 % más; en el estudio, entre un 6,1 y un 9,7 %. En cuesta es una extrapolación: no se ha comprobado.
- «Suave», «Medio» y «Fuerte» también cuentan el chaleco, en todas las pantallas.
- La cuesta va de punto en punto, así que al recalcular el esfuerzo queda muy cerca, no clavado.
- Cada sesión empieza sin chaleco. Si se olvida ponerlo, no se puede corregir después.
