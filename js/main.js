// Arranque. El orden importa: primero lo guardado, luego los botones y al final la cinta.
import * as account from './account.js';
import { say, wait } from './base.js';
import * as bluetooth from './bluetooth.js';
import * as control from './control.js';
import * as copy from './copy.js';
import * as demo from './demo.js';
import * as header from './header.js';
import * as install from './install.js';
import { drawPage } from './screen.js';
import * as screen from './screen.js';
import * as routes from './routes.js';
import * as sessions from './sessions.js';
import { S } from './state.js';
import { claim, keep, load, me } from './store.js';
import { showSum, tick } from './workout.js';
import * as workout from './workout.js';

load();
S.view = me.i;
for (const x of [header, bluetooth, control, demo, account, sessions, routes, workout, screen, copy]) x.init();
account.drawCloud();
drawPage();
install.init();
header.draw();
if (S.run?.over) showSum(); else if (S.run) tick();

await claim();
keep();
account.sync();
await wait(800);                                           // en iPhone el Bluetooth lo añade la app o extensión después de cargar
if (!navigator.bluetooth && !S.demo) say(bluetooth.whyNot());
else if (!me.seen && !bluetooth.wanted && !S.demo) say('Antes de conectar, enciende la cinta y cierra la app de Urevo.');
else bluetooth.again();
