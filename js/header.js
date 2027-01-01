// Cabecera: estado de la conexión, datos en directo y totales de hoy.
import { $, dec, num } from './base.js';
import { wanted } from './bluetooth.js';
import { dayKey, dayOf } from './days.js';
import { S } from './state.js';

export function draw() {
  const show = (id, x, f) => { $(id).textContent = x === undefined ? '–' : f(x); };
  show('kmh', S.live.kmh, x => dec(x, 1));
  const inc = S.live.inc || 0;
  $('tilt').setAttribute('transform', `rotate(${-Math.atan(inc / 100) * 180 / Math.PI} 14 94)`);
  $('pct').setAttribute('y', 68 - inc * 3.1);
  $('pct').textContent = S.live.inc === undefined ? '' : `${dec(inc, 0)} %`;
  status();
}

// Estado de la conexión, siempre visible. Los datos en directo solo salen si hay cinta y no hay sesión en marcha.
export function status() {
  $('st').textContent = S.demo ? 'Demo, datos inventados' : S.linked ? 'Cinta conectada' : wanted ? 'Conectando…' : 'Cinta sin conectar';
  $('go').textContent = wanted || S.demo ? 'Desconectar' : 'Conectar';
  $('live').hidden = !(S.linked || S.demo) || !!S.run;
  drawDay();
}

export function drawCard() {
  const rows = Object.entries(S.card).map(([k, x]) => `${k}: ${x}`);
  $('card').textContent = rows.length ? rows.join('\n') : 'Aún sin datos.';
  $('copy').hidden = !rows.length;
}
let offset = 0, before = 0;
export const still = matchMedia('(prefers-reduced-motion: reduce)');
function roll(t) {                                         // 290 unidades del dibujo = 1 m de banda
  const dt = Math.min(.1, (t - before) / 1000); before = t;
  if (S.live.kmh && !still.matches) { offset = (offset + S.live.kmh / 3.6 * 290 * dt) % 30; $('belt').setAttribute('stroke-dashoffset', offset); }
  requestAnimationFrame(roll);
}

export function drawDay() {
  const o = dayOf(dayKey());
  $('stats').hidden = !!S.run || !(S.linked || o.s > 0);
  $('ds').textContent = num(o.steps); $('dk').textContent = dec(o.km, 2); $('dm').textContent = dec(Math.floor(o.s / 60), 0); $('dc').textContent = dec(o.k, 0);
}

export function init() {
  requestAnimationFrame(roll);
}
