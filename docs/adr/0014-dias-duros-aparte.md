# ADR-0014: Los días duros se ajustan aparte y llegan al 14 %

**Estado:** Aceptada. **Fecha:** enero de 2027. **Decide:** el dueño del proyecto.

## Contexto

El objetivo es mejorar la forma física. Una sola dureza, de -3 a +2, movía todo el plan: responder «Fácil» a la Base endurecía los intervalos y al revés, y los intervalos no pasaban del 10 % de cuesta. Con los valores de fábrica piden entre 6 y 7,5 MET, que para alguien de forma media es un 56-65 % de su capacidad. Los estudios de intervalos trabajan por encima del 80 %.

## Decisión

- **Cuestas de fuerza** e **Intervalos** tienen su propia dureza, `steep`, de -3 a +6. Con +6, los intervalos llegan al 14 % en la tercera semana. Los retos cuentan como día duro.
- Las Cuestas suben solas: 10, 12 y 14 %.
- Se alargan la **Base** (50-60 min) y la **Ruta larga** (62-70). Los días duros no.
- En la semana de descarga, los días duros no pasan del 11 %.

## Opciones

| Opción | A favor | En contra |
|---|---|---|
| **Dureza aparte para los días duros** | Lo suave sigue suave y lo duro puede ser duro | Un dato más que guardar |
| Subir el tope de la dureza única | Una línea | La Base dejaría de ser cómoda |
| Alargar todas las sesiones | Sencillo | En los intervalos, más de 20-30 min apenas añade |

## Por qué estas duraciones

[Un metaanálisis de 2026](https://doi.org/10.1007/s40279-026-02528-y) (69 ensayos, 2.387 personas) midió cuánto mejora la capacidad máxima según los minutos por sesión, sin contar calentamiento:

- **Intervalos:** el efecto llega al máximo hacia los 23 minutos, pausas incluidas.
- **Ritmo moderado:** sube de forma lineal y no se vio techo hasta 63 minutos, lo más largo que se probó.

Son medias de gente poco entrenada, con márgenes de error amplios. Nadie ha probado este plan.

## Consecuencias

- Los datos de antes no traen `steep`. Mientras no se responda a un día duro vale la dureza general, así que nada cambia de golpe.
- Un aparato con la versión anterior ignora el ajuste nuevo. La base de datos no necesita cambios: guarda los ajustes por nombre.
