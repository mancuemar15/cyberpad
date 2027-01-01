// Arranque. El orden importa: primero lo guardado, luego los servicios y al final la cinta. Hasta el primer await no hay esperas, así que
// la pantalla ya se dibuja con los datos.
import * as account from './account/sync.ts';
import * as connection from './belt/connection.ts';
import { wait } from './belt/gatt.ts';
import * as install from './install.ts';
import { recall } from './nav/state.ts';
import * as save from './storage/save.ts';
import { me } from './storage/state.ts';
import { claim } from './storage/turn.ts';
import * as session from './workout/session.ts';

export async function start() {
  save.load(); recall(me().log);
  for (const x of [save, account, connection, session, install]) x.init();
  session.tick();
  await claim(() => { connection.finish(''); });
  save.keep(); void account.sync();
  await wait(800);                                         // en iPhone el Bluetooth lo añade la app o extensión después de cargar
  connection.greet();
}
