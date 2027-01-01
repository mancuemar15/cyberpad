# Seguridad

Lo que tienes que hacer tú:

- **Ten siempre el mando a mano.** Si se corta el Bluetooth, la cinta puede seguir en marcha.
- La parada no es inmediata: espera a que la banda se detenga antes de bajarte.
- Prueba cada novedad sin nadie encima. No arranques la cinta con niños o mascotas cerca.
- Baja el ritmo o para si te mareas, te duele el pecho o te falta el aire más de lo normal, y consúltalo con un médico.

## Lo que garantiza el código

Cada regla tiene su prueba. Si falla una, la web no se publica.

- **Parar está siempre a la vista** cuando hay cinta, sin confirmación. Actúa con un toque corto; si el dedo aprieta más de medio segundo o resbala, no para y lo dice: [ADR-0016](adr/0016-toque-corto.md).
- **Parar adelanta a todo:** anula las órdenes en espera, insiste hasta tres veces y se fía de la velocidad que marca la cinta, no de su respuesta. Si no obedece, lo avisa.
- **Nunca arranca sola.** Arrancar pide dos toques seguidos.
- **No manda velocidad ni cuesta con la banda quieta**, ni con datos de hace más de 3,5 segundos.
- **Cambia la velocidad en pasos de 0,5 km/h como máximo.**
- **Avisa en pantalla 10 segundos antes** de cada cambio programado.
- **Respeta el mando:** en automático manda una vez por tramo y no corrige lo que cambies a mano.
- **Tras un corte no repite nada:** solo vuelve a pedir el control. Y no da por hecho que la banda haya parado.

## Lo que no puede garantizar

- Con el móvil bloqueado o en otra app, el iPhone congela la web: no llegan ni avisos ni órdenes.
- Sin conexión, Parar no llega a la cinta. Sigue en pantalla para decirte que uses el mando.

## Para quien cambie el código

Las órdenes salen solo de `src/services/belt/control.ts`. Sus pruebas son `control.test.ts`, a su lado, y `tests/control.test.js`, sobre la web compilada. Cómo habla con la cinta: [bluetooth.md](bluetooth.md).
