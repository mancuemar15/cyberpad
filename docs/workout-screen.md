# Pantalla de entreno

- Velocidad, inclinación y tiempo legibles de un vistazo al caminar.
- Controles difíciles de pulsar sin querer.
- En entrenos programados, avisa antes de cambiar velocidad o inclinación.
- Si se pierde la conexión, indícalo claramente, no asumas que la cinta ha parado y pide usar sus mandos físicos.

## Cómo se cumple

`momentOf()`, en `src/domain/moment.ts`, decide qué se enseña. `src/screens/walk` solo lo dibuja.

| Momento | Cuándo | Qué dice el suelo |
|---|---|---|
| `go` | Caminando | Zona de esfuerzo, tiempo que llevas, pasos y lo que viene después. Si no vas a lo que toca, qué poner |
| `go` con sorpresa | Como mucho una vez, 20 segundos | Qué propone. Los dos botones pasan a ser Vamos y Hoy no: [ADR-0020](adr/0020-que-apetezca-volver.md) |
| `soon` | Los 10 segundos antes de un cambio | A qué cambia, y si lo hace la cinta o tú |
| `held` | En pausa | Lo que llevas |
| `wait` | La banda está parada | Cómo arrancar |
| `cut` | Se ha perdido la conexión. Manda sobre todos los demás | Que puede seguir en marcha y que uses el mando |

- **Nada cambia de sitio:** cada pieza mide siempre lo mismo. Los botones no encogen; las cifras ocupan lo que sobra.
- **Ajustar** abre por el **nivel**, que cambia todo lo que queda, y da paso a los mandos: [ADR-0019](adr/0019-nivel-a-mitad-de-sesion.md). Si la cinta no va a lo que toca, abre por los mandos.
- **Ajustar** esconde todo eso en el móvil. Se cierra solo a los 20 segundos y siempre que hay que avisar de algo.
- **Un dato de hace más de 6 segundos** se pinta en gris y dice su edad.

Lo comprueba `tests/layout.test.js`, en 14 momentos y 4 tamaños de pantalla, y con la letra un 30 % más grande. Por qué es así: [ADR-0011](adr/0011-entreno-sin-saltos.md).
