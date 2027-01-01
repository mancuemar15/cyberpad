# Rediseño en curso

No preguntes, salvo en la pausa del paso 4. Ante una duda, elige la opción más segura y reversible, anótala aquí y sigue.
Trabaja en una rama nueva con commits pequeños. No hagas merge ni despliegues.
Marca cada paso al terminarlo:

- [x] 1. Revisar stack, pantallas, componentes y conexión.
- [x] 2. Crear el simulador si no existe.
- [x] 3. Definir el sistema en DESIGN.md.
- [ ] 4. PAUSA: maquetar entreno, rutas, configuración y datos sin modificar todavía las pantallas de la app. Enseñar capturas a ancho de iPhone y escritorio, comparando lo actual con la propuesta. Esperar mi visto bueno; si pido cambios, ajustar y volver a enseñar.
- [ ] 5. Crear tokens y componentes.
- [ ] 6. Aplicarlos a entreno, rutas, configuración y datos.
- [ ] 7. Pasar tests, lint y revisión visual en móvil y escritorio; corregir fallos.
- [ ] 8. Informar con capturas del resultado: qué se hizo, decisiones, qué no se pudo verificar y pruebas que debo hacer en Bluefy.

Rama: `claude/sistema-de-diseno`.

## Revisión del paso 1

- **Stack:** HTML, CSS y módulos de JavaScript sin dependencias. `build.js` los junta con esbuild en un solo archivo. Pruebas con `node --test` y Playwright.
- **Pantallas:** Hoy (sesión, plan, sesiones guardadas y totales), Rutas, Trabajar y Ajustes. La sesión en marcha ocupa la misma página que Hoy.
- **Estilo:** hay seis colores con nombre, pero los tamaños, espacios y radios van sueltos en `css/app.css`, y casi todo se aplica por `id`, así que nada se puede reutilizar.
- **Componentes:** no hay. Hay botones (tres tipos), selectores, listas desplegables, barras, mandos de más y menos y avisos, cada uno a su manera.

Lo que incumple las reglas, de más a menos grave:

1. **Parar desaparece al perder la conexión**, y también con la banda quieta.
2. **Ningún aviso visual antes de un cambio de velocidad o cuesta.** Solo hay voz, que se puede apagar, y al trabajar nada.
3. Los botones de subir velocidad están pegados a Parar y responden a un toque suelto.
4. Mientras caminas, lo más grande son los pasos. El tiempo que queda es lo cuarto en tamaño.
5. Ver los datos exige abrir desplegables dentro de Hoy.
6. El naranja actual (`#ff4a1c`) es casi el de Strava, y `DESIGN.md` pide no copiar paletas.
7. Las fuentes vienen de Google: sin red ni caché, cambia la letra.

## Decisiones

- **Simulador:** ya existía dentro de las pruebas. Ahora es `sim/cinta.js`, lo usan las pruebas y `npm run sim`, y se comprueba que no se publica.
- **Acento:** de naranja a azul cobalto. El naranja era casi el de Strava, y dejar los cálidos libres permite que el rojo signifique solo Parar y peligro.
- **Letra:** Archivo, en vez de Instrument Sans y Sofia Sans Condensed. Cubre cifras y texto con un archivo de 103 KB y evita depender de Google.
- **Datos, pestaña propia:** hoy están en desplegables al final de otra pantalla.
- **Maquetas:** en `docs/maquetas`, con la lógica y los datos de ejemplo reales. Se ven con `npm run sim` en `/docs/maquetas/index.html?p=entreno`, y `node sim/maquetas.js <carpeta>` las fotografía y avisa si algo se corta. Cuando la app las tenga aplicadas, se borran.
- **Parar cabe siempre:** los controles no encogen nunca y las cifras ocupan lo que sobre. Medido de 375×560 a 1280×800. Bluefy deja menos alto que Safari.
- **Ajustar en dos pasos:** los botones de velocidad y cuesta quedan detrás de **Ajustar** en el móvil, para no tocarlos sin querer. En escritorio están siempre, porque se usan con ratón.
- **Aviso de cambio:** ocupa el suelo los 10 segundos anteriores, también al trabajar. La voz y el pitido siguen siendo opcionales.
- **Sin conexión:** Parar sigue en su sitio, en discontinuo, y dice que no llega. No se guarda ninguna orden para después, porque nada se repite tras un corte.
- **Pasos siempre a la vista:** el dueño los echó en falta. Van grandes sobre el suelo, a la derecha, donde la cuesta deja hueco. Los tapan el aviso de cambio, 10 segundos, Ajustar mientras está abierto en el móvil y el aviso de conexión perdida. Km y kcal, al pausar y al terminar.
- **Fuera el naranja** de las zonas: no le gusta al dueño. Tampoco le convencieron violeta, fucsia ni azul.
- **Paletas de la tercera ronda** (`?c=` en las maquetas): `senal`, negro y amarillo; `reloj`, azul, verde y amarillo; `bosque`, un solo verde. Salen de mirar apps parecidas: casi todas usan base neutra y un solo acento, y para el esfuerzo van de frío a cálido. El manual de Garmin lo confirma (gris, azul, verde, naranja, rojo); el resto viene de una galería de terceros, sin contrastar. Son consulta: no se copia ningún valor.
- **El color, en la línea del suelo y en los datos**, no en toda la superficie.
- **Caminando no se mueve nada:** el suelo mide siempre lo mismo, con sitio para un 14 % de cuesta, y las cifras no cambian de tamaño según el número. `sim/maquetas.js` lo comprueba en 16 momentos y 4 tamaños, de 0 a 99.999 pasos.
- **Saltos medidos en la app actual** (CLS; bueno es 0,1 o menos): abrir 0,08, conectar 0,33, perder la conexión 0,17, recuperarla 0,21. Cambiar el número de pasos no mueve nada. Se corrigen en el paso 6, con una prueba que falle si vuelven.
- **Icono de la app:** pasará al acento elegido en el paso 6.

## Estado

Paso 4: tercera ronda, con paletas D, E y F y la pantalla que no se mueve. **Esperando que elija una.** La app no se ha tocado.
