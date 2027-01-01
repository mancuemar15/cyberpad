// Lo que cambia y comparten varios archivos. Lo que solo cambia un archivo vive en él y los demás lo importan.
export const S = {
  // Cinta
  live: {},                                                // último mensaje de la cinta
  card: {},                                                // su ficha
  lastPacket: 0,
  linked: false,                                           // conectada y enviando datos
  demo: null,
  hold: 0, counted: false,                                 // al conectar se espera a saber hasta dónde contó el otro aparato
  // Datos
  dirty: false,                                            // hay algo por subir a la base de datos
  mine: false,                                             // esta pestaña tiene el turno y puede guardar
  // Pantalla
  run: null,                                               // sesión en marcha
  page: 'train', routeOpen: false,                         // pestaña y, en Rutas, si hay una abierta
  view: 0, custom: null,                                   // sesión del plan que se está viendo, o entreno pegado
  audio: null,
};
