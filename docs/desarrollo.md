# Trabajar en el código

Hace falta Node 22.22 o posterior.

```
npm install
npx playwright install chromium   # solo la primera vez
npm run sim                       # la web con una cinta simulada, en localhost:5173/?datos
npm test                          # todo lo que se comprueba antes de publicar
```

**Nunca se prueba con la cinta de verdad.** El simulador: [bluetooth.md](bluetooth.md#el-simulador).

## Cómo está repartido

```
src/
  domain/    Cálculo puro: entrenos, rutas, esfuerzo, datos. Sin navegador.
  services/  Lo que habla con fuera: cinta, sesión en marcha, guardado, cuenta.
  ui/        Componentes reutilizables. No saben nada de cintas.
  screens/   Pantallas: unen servicios y componentes.
  styles/    tokens.css, el único sitio con valores.
public/      Lo que se copia tal cual: letra, iconos, manifiesto y sw.js.
sim/         La cinta simulada, los datos de ejemplo y las capturas.
tests/       Recorridos en un navegador, con la web ya compilada.
supabase/    La base de datos.
```

Cada capa solo conoce a las de abajo, y ESLint lo vigila. Por qué: [ADR-0007](adr/0007-capas.md).

## Cómo se trabaja

1. **Escribe la prueba y mírala fallar.** Elige el nivel más barato que la detecte:

   | Qué cambias | Dónde va la prueba | Cómo se lanza |
   |---|---|---|
   | Un cálculo o un servicio | Al lado, `*.test.ts` | `npm run unit` |
   | Un componente o una pantalla | Al lado, `*.test.tsx` | `npm run unit` |
   | Algo que dependa del navegador: tamaños, instalar, base de datos | `tests/` | `npm run build && npm run e2e` |

2. Escribe el código que la cumple.
3. Ordénalo y pasa `npm run check`: tipos, estilo y pruebas unitarias, en unos segundos.
4. Si la decisión es cara de deshacer, escribe un [ADR](adr/README.md).

## Con más detalle

### Dónde está cada cosa

| Quiero cambiar… | Archivo |
|---|---|
| Una sesión del plan | `SESSIONS`, en `domain/plan.ts`. El orden importa: el avance se guarda por posición |
| Una ruta | `ROUTES`, en `domain/routes.ts`: un `id` nuevo y `k: [[km, pendiente media], …]`. Usa pendientes medidas y cita la fuente |
| El modo trabajar | `DESK`, `GRADES` y `SHAPES`, en `domain/desk.ts` |
| Lo que se ve al caminar, en cada momento | `momentOf()`, en `domain/moment.ts` |
| Lo que se manda a la cinta | `services/belt/control.ts`. Lee antes [seguridad.md](seguridad.md) |
| Lo que se guarda | `domain/saved.ts`. Lee antes [datos.md](datos.md#cambiar-lo-que-se-guarda) |
| Un color, un tamaño o un espacio | `styles/tokens.css`. Lee antes [DESIGN.md](../DESIGN.md) |
| Un componente | `ui/`. Están en [components.md](components.md) |
| Otra cinta FTMS | `LIMIT`, en `domain/limits.ts`, y `FILTERS`, en `services/belt/gatt.ts` |

### Abrir sin internet

`public/sw.js` no debe guardar nada de la base de datos ni borrar almacenes que no empiecen por `cyberpad-`: el dominio se comparte con otras webs. Si cambias la lista de archivos, sube el número de `CACHE`.

### Claves de acceso

Para entrar sin contraseña hay que activarlas una vez en el panel de Supabase, en **Authentication, Passkeys**:

| Campo | Valor |
|---|---|
| Nombre (Relying Party Display Name) | `CyberPad` |
| Dominio (Relying Party ID) | `mancuemar15.github.io` |
| Orígenes (Relying Party Origins) | `https://mancuemar15.github.io` |

No cambies el dominio después: las claves ya creadas dejarían de valer. Por qué así: [ADR-0018](adr/0018-entrar-con-clave-de-acceso.md).

### Publicar

GitHub pasa todas las comprobaciones en cada PR. Al fusionar en `main` las repite y, solo si pasan, publica. Lo hace `.github/workflows/publicar.yml`, y necesita que en **Settings, Pages**, **Source** sea **GitHub Actions**. Supabase aplica las migraciones nuevas al fusionar.
