# Rediseño en curso

No preguntes, salvo en la pausa del paso 4. Ante una duda, elige la opción más segura y reversible, anótala aquí y sigue.
Trabaja en una rama nueva con commits pequeños. No hagas merge ni despliegues.
Marca cada paso al terminarlo:

- [x] 1. Revisar stack, pantallas, componentes y conexión.
- [x] 2. Crear el simulador si no existe.
- [x] 3. Definir el sistema en DESIGN.md.
- [x] 4. PAUSA: maquetar entreno, rutas, configuración y datos sin modificar todavía las pantallas de la app. Enseñar capturas a ancho de iPhone y escritorio, comparando lo actual con la propuesta. Esperar mi visto bueno; si pido cambios, ajustar y volver a enseñar.
- [x] 5. Crear tokens y componentes.
- [x] 6. Aplicarlos a entreno, rutas, configuración y datos.
- [x] 7. Pasar tests, lint y revisión visual en móvil y escritorio; corregir fallos.
- [x] 8. Informar con capturas del resultado: qué se hizo, decisiones, qué no se pudo verificar y pruebas que debo hacer en Bluefy.

Rama: `claude/sistema-de-diseno`. Sin fusionar.

## Qué falta

Las [pruebas con la cinta de verdad](pruebas-bluefy.md), que solo puede hacer el dueño, y fusionar la rama.

## Decisiones

Las importantes están en [adr](adr/README.md). Las pequeñas de este rediseño:

- **Datos tiene pestaña propia.** Antes estaban en desplegables al final de Hoy.
- **Terminar va detrás de Pausa**, y **Siguiente**, detrás de Ajustar en el móvil: no se pulsan sin querer. En el ordenador, Ajustar no hace falta: los mandos están a la vista.
- **Ajustar se cierra solo** a los 20 segundos y cuando hay que avisar de un cambio.
- **Tras un corte hay dos salidas:** Reintentar y Usar el mando, para no dejar la sesión atrapada en el aviso.
- **Caminar sin sesión:** la velocidad va en un botón junto a Parar, y al tocarlo salen los mandos.
- **Las rutas se abren por la primera etapa sin hacer.**
- **Dos toques seguidos en la cuesta suben dos puntos.** Antes, el segundo a veces se perdía. Las órdenes son las mismas.
- **Un peso imposible ya no borra el que había.** Para quitarlo, se deja vacío.
- **Se quitan dos dibujos** de la vista previa, la cinta en miniatura y la subida acumulada: repetían lo que dice el texto.
- **`borde de controles` un punto más oscuro** que en las maquetas, para llegar al contraste 3:1 sobre los paneles.

## Qué había antes

Lo que incumplía las reglas y ya está resuelto:

1. Parar desaparecía al perder la conexión y con la banda quieta.
2. Ningún aviso en pantalla antes de un cambio de velocidad o cuesta.
3. Los botones de subir velocidad estaban pegados a Parar.
4. Mientras caminabas, el tiempo que queda era lo cuarto en tamaño.
5. Ver los datos exigía abrir desplegables dentro de Hoy.
6. El color de acento era casi el de Strava.
7. La letra venía de Google: sin red, cambiaba.
8. La página saltaba: 0,33 al conectar, 0,17 al perder la conexión y 0,21 al recuperarla. Lo bueno es 0,1 o menos; ahora la prueba exige menos de 0,02.
