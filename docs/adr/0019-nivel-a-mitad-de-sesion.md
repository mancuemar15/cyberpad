# ADR-0019: Subir o bajar de nivel a mitad de sesión

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

Un día vas sobrado y otro no puedes. Hasta ahora, subir la cuesta a mano duraba solo hasta el siguiente tramo.

## Decisión

En **Ajustar** se elige un **nivel**: Suave, Medio, Fuerte, Muy fuerte o A tope. La app calcula la cuesta de lo que queda para que cueste eso. Con otro toque se vuelve a lo previsto.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Elegir nivel** | Un toque; es lo que notas al caminar | Hay que confiar en el cálculo |
| Sumar puntos de cuesta | Se sabe qué hace | Muy manual; un punto no cuesta igual a 3 que a 5,5 km/h |
| Que la app suba sola | Nada que tocar | Sin pulsómetro no sabe cómo vas |

## Las reglas

- **Solo cambian los tramos de esfuerzo, todos en la misma medida.** Los suaves y la vuelta a la calma siguen igual: recuperar es lo que permite apretar.
- **Cambia la cuesta.** La velocidad, solo si la cuesta no da más de sí: al 14 % sube un poco y en llano baja. Nunca pasa de 5,5 km/h.
- **Los niveles buscan 3,5, 5, 6, 7 y 8 MET** en el tramo más duro. Medio y Fuerte son los ritmos Firme y Fuerte de las rutas.
- **La cinta solo cambia al tocar,** y solo si el tramo de ahora es de esfuerzo. Los demás cambian a su hora, con su aviso.
- **El plan aprende.** Subir y responder «En su punto» se queda para la próxima, hasta dos puntos. Bajar quita uno: puede ser solo un mal día.

Los niveles y lo que aprende el plan son criterio propio: no se han probado con nadie.

## Consecuencias

- Ajustar abre por el nivel. Si la cinta no va a lo que toca o no está conectada, abre por los mandos. De uno se pasa al otro.
- Trabajando no sale, ni en una sesión toda suave.
- En una ruta real, subir de nivel la hace más dura que la de verdad. Los metros que se apuntan son los que has subido.
