# De dónde salen los entrenos

- **El plan** dura 4 semanas, con 5 sesiones cada una. Sube tres y baja la cuarta. Cada día te dice qué toca y por qué.
- **Dos días duros** (Cuestas de fuerza e Intervalos) mejoran la forma por intensidad. **Los suaves**, por tiempo.
- **Se ajusta a ti.** Al terminar respondes si ha sido fácil, en su punto o muy duro, y las próximas cuestas de ese tipo suben o bajan un punto.
- **El esfuerzo se mide en MET**, juntando velocidad y cuesta: suave es menos de 3,6; medio, hasta 5,7; fuerte, lo demás.
- **Nunca se pasa de 6 km/h ni del 14 %.**

Es una guía, no un consejo médico.

## Con más detalle

- **Intensidad.** Se estima con la ecuación de caminar del ACSM: `VO2 = 0,1·v + 1,8·v·pendiente + 3,5`, con `v` en m/min. Dividido entre 3,5 da los MET. Es menos precisa por debajo de 3 km/h.
- **Plan.** Cinco sesiones por semana: Base, Cuestas de fuerza, Paseo activo, Intervalos 3+3 y Ruta larga. La carga sube tres semanas y baja la cuarta. Minutos y cuesta máxima de fábrica:

  | Sesión | Semana 1 | Semana 2 | Semana 3 | Descarga |
  |---|---|---|---|---|
  | Base | 50 min, 5 % | 55, 5 % | 60, 5 % | 50, 5 % |
  | **Cuestas de fuerza** | 38 min, 10 % | 45, 12 % | 45, 14 % | 38, 8 % |
  | Paseo activo | 40 min, 2 % | 40, 2 % | 40, 2 % | 40, 2 % |
  | **Intervalos 3+3** | 40 min, 6 % | 40, 7 % | 46, 8 % | 40, 5 % |
  | Ruta larga | 62 min, 6 % | 66, 7 % | 70, 8 % | 54, 6 % |

  Por qué estas duraciones: [ADR-0014](adr/0014-dias-duros-aparte.md).
- **Cómo de fuerte.** En los tramos fuertes de los intervalos solo deberías poder decir unas pocas palabras. Si puedes charlar, responde «Fácil».
- **Ajuste.** Al terminar se responde fácil, en su punto o muy duro. Eso sube o baja un punto la inclinación de las próximas sesiones del mismo tipo: las suaves entre -3 y +2, y los días duros y los retos entre -3 y +6. En la descarga, los días duros no pasan del 11 %. Son reglas fijas, no IA.
- **Qué toca hoy.** Depende del día de la semana y de lo que lleves hecho: dos días duros sin juntarlos, uno suave, dos de fuerza en casa y la ruta larga. Las reglas y sus límites: [ADR-0017](adr/0017-que-toca-hoy.md). Con menos de la mitad de la sesión no cuenta. Un reto vale por un día duro; una ruta, por un día duro entre semana y por la larga en fin de semana.
- **Pasos.** El objetivo es de 10.000 al día. Casi todo el beneficio llega entre 7.000 y 9.000, y hasta 12.000 aún añade algo. Los pasos los cuenta la cinta. Los minutos que faltan dependen de la velocidad: la que lleva la banda o, si está quieta, la de la tarea elegida en Trabajar. Parten de los pasos por minuto medidos en cinta en adultos de 21 a 40 años (76 a 2 km/h, 84 a 2,4, 96 a 3,2) y se corrigen con tu zancada, según tus cinco últimas sesiones medidas. El cálculo está en `src/domain/goal.ts`.
- **Trabajar.** La velocidad es fija según la tarea, para poder teclear, y lo que cambia es la cuesta. Hay cinco recorridos (olas, colinas, escalones, repechos y pirámide): cada día toca uno y **Otro recorrido** lo cambia. La cuesta máxima es 6, 10 o 14 %, y se reduce al revisar a fondo o en llamadas. En las bajadas nunca se queda en llano, para que la sesión no se haga floja. Aquí los cambios automáticos vienen activados y se eligen aparte de los del plan.
- **Ritmo de las rutas.** La ruta fija los kilómetros y las cuestas; el ritmo fija el esfuerzo, y de ahí sale la velocidad en cada tramo:

  | Ritmo | Esfuerzo | Tope en llano | Al 6 % | Al 10 % | Al 14 % | Al hablar |
  |---|---|---|---|---|---|---|
  | Paseo | 4 MET | 4,0 km/h | 3,0 | 2,2 | 2,0 | Conversación normal |
  | Firme | 5 MET | 4,8 km/h | 4,0 | 3,0 | 2,4 | Frases completas, sin poder cantar |
  | Fuerte | 6 MET | 5,5 km/h | 5,0 | 3,7 | 3,0 | Frases cortas |

  Son más o menos el 46, 58 y 70 % de la capacidad máxima de un adulto medio de 30 a 59 años en Estados Unidos. Hablar empieza a costar hacia el 63 %, de media, y lo que se aguanta de 40 a 60 minutos ronda el 76 %. Varía mucho de una persona a otra: **Esfuerzo**, dentro de cada ruta, sube o baja los tres ritmos de medio en medio MET, sin tocar el llano. Los estudios se consultaron en resúmenes, no en los artículos completos, y ninguno ha probado esta tabla.
- **Rutas GPX.** Un GPS falla varios metros en altitud, así que se suaviza en unos 100 m y se juntan los trozos de pendiente parecida hasta que cada tramo cuenta al menos 3 m de diferencia. Los saltos de más de 1 km sin datos no cuentan. La subida suele salir menor que la que marca la web de origen si esa no suaviza.
- **Calorías.** `MET · 3,5 · kg / 200` por minuto. Son totales, incluyen el gasto en reposo. El chaleco suma solo a lo que cuesta moverse, tanto en las calorías como en el esfuerzo.
- **Subida.** Distancia por el seno del ángulo. Equivale al desnivel positivo de una ruta.

Límites que nunca se superan: 1 a 6 km/h y 0 a 14 %, o los que declare la cinta si son más estrechos.

## Entrenos a medida

En **Ajustes, Pegar un entreno o una copia** se puede pegar un entreno en este formato. Sirve cualquier texto que contenga el JSON.

```json
{"n": "Nombre", "why": "Para qué sirve", "t": [[5, 3, 0], [4, 5.5, 8], [3, 2.5, 0]]}
```

Cada tramo es `[minutos, km/h, % de inclinación]`. Máximo, 80 tramos y 2 horas. Los valores fuera de los límites se recortan.

Para pedírselo a una IA:

> Diseña un entreno de 40 minutos para una cinta de caminar de 1 a 6 km/h y de 0 a 14 % de inclinación. Incluye calentamiento y vuelta a la calma. Devuelve solo este JSON: {"n": nombre, "why": objetivo, "t": [[minutos, km/h, % entero], ...]}

## Fuentes

- Viajes, altitudes y distancias aproximadas: [Hoya del Portillo y Refugio Poqueira](https://www.miteco.gob.es/content/dam/miteco/es/parques-nacionales-oapn/red-parques-nacionales/parques-nacionales/Hoya%20del%20portillo-Refugio%20del%20Poqueira_tcm30-68907.pdf), [Capileira y el Mulhacén](https://andaltura.com/ruta/capileira-mulhacen-por-las-acequias/), [Refugio de Altavista](https://www.tenerifeon.es/equipamientos/refugio/refugio-de-altavista), [Camino Francés](https://santiago.es/en/camino-de-santiago/french-way) y [sus etapas desde Sarria](https://www.alberguescaminosantiago.com/camino-frances/guia-etapas/)
- Chaleco lastrado: [caminar con el 10 % del peso, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13451251/), leído completo
- Minutos e intensidad: [Mattioni Maturana y otros, 2026](https://doi.org/10.1007/s40279-026-02528-y), leído completo
- Cuánto a la semana: [OMS, 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/) y [Lee y otros, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9378548/)
- Pasos por minuto a cada velocidad: [CADENCE-adults, 2019](https://pmc.ncbi.nlm.nih.gov/articles/PMC6337834/)
- Pasos al día y dos días intensos por semana: [revisión de 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13927039/)
- Ritmo de las rutas: [umbral ventilatorio, FRIEND 2020](https://www.sciencedirect.com/science/article/abs/pii/S001236921934379X), [máximo esfuerzo sostenible, 2013](https://journals.lww.com/acsm-msse/Fulltext/2013/06000/Determination_of_Maximal_Lactate_Steady_State_in.26.aspx), [velocidad elegida en cinta, Malatesta 2017](https://pubmed.ncbi.nlm.nih.gov/28687953/) y [Compendio de Actividades Físicas 2024](https://pacompendium.com/walking/)
- Intervalos 3+3: [Nemoto y otros, 2007](https://pubmed.ncbi.nlm.nih.gov/17605959/)
- Caminar trabajando: [Larson y otros, 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4398464/)
- Alpe d'Huez: [pendiente por kilómetro](https://www.swi-cycling.com/climbs/alpe-dhuez-le-bourg-doisans)
- Lagos de Covadonga: [carteles de pendiente de la carretera](https://www.wikiloc.com/cycling-trails/los-lagos-de-covadonga-2017-17873001)
- O Cebreiro: [desnivel por tramos](https://www.caminodesantiagoreservas.com/es/actualidad/noticias/la-subida-al-o-cebreiro-camino-frances). El reparto dentro de cada tramo es aproximado
