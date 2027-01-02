# Decisiones de arquitectura (ADR)

Por qué CyberPad es como es. Lee solo la que necesites: cada una cabe en una pantalla y el título dice lo que se decidió.

| Nº | Decisión | Estado |
|---|---|---|
| [0001](0001-web-estatica-con-web-bluetooth.md) | Web estática que habla con la cinta por Web Bluetooth | Aceptada |
| [0002](0002-supabase-con-copia-en-el-aparato.md) | Supabase como base de datos, con copia en el aparato | Aceptada |
| [0003](0003-un-solo-archivo-publicado.md) | Publicar la web en un solo archivo | Aceptada |
| [0004](0004-cinta-simulada.md) | Desarrollar y probar solo con una cinta simulada | Aceptada |
| [0005](0005-esfuerzo-en-met.md) | Medir el esfuerzo en MET | Aceptada |
| [0006](0006-typescript-react-y-react-aria.md) | TypeScript, React y React Aria Components | Aceptada |
| [0007](0007-capas.md) | Tres capas: dominio, servicios e interfaz | Aceptada |
| [0008](0008-estado-con-zustand.md) | Estado en stores de Zustand, fuera de React | Aceptada |
| [0009](0009-tokens-y-css-modules.md) | Estilos con tokens y CSS Modules | Aceptada |
| [0010](0010-tdd.md) | TDD, con tres niveles de prueba | Aceptada |
| [0011](0011-entreno-sin-saltos.md) | En el entreno no se mueve nada y Parar actúa al tocar | Aceptada |
| [0012](0012-paleta-verde-bosque.md) | Paleta de un solo verde y «el suelo» | Aceptada |
| [0013](0013-armazon-que-no-se-desliza.md) | La página no se desliza, solo su contenido | Aceptada |
| [0014](0014-dias-duros-aparte.md) | Los días duros se ajustan aparte y llegan al 14 % | Aceptada |
| [0015](0015-sin-ampliar.md) | La página no se puede ampliar | Aceptada |
| [0016](0016-toque-corto.md) | Solo cuenta el toque corto y quieto | Aceptada |
| [0017](0017-que-toca-hoy.md) | Qué toca hoy, con reglas fijas | Aceptada |
| [0018](0018-entrar-con-clave-de-acceso.md) | Entrar sin contraseña, con clave de acceso | Aceptada |
| [0019](0019-nivel-a-mitad-de-sesion.md) | Subir o bajar de nivel a mitad de sesión | Aceptada |
| [0020](0020-que-apetezca-volver.md) | Que apetezca la sesión y sea fácil volver | Aceptada |

## Añadir una

1. Copia la estructura de cualquiera: **Contexto, Decisión, Opciones, Consecuencias**.
2. Usa el número siguiente y añádela a la tabla.
3. Una decisión aceptada no se reescribe. Si cambia, se crea otra y la antigua pasa a «Sustituida por».

Van aquí las decisiones caras de deshacer o que alguien podría cuestionar. Las pequeñas se quedan en el código.
