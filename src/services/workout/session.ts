// Sesión en marcha: cronómetro, tramos, avisos y resultado. Lo que se ve en cada momento lo calcula domain/moment.ts.
import type { Day } from '../../domain/days.ts';
import { EMPTY, FIELDS } from '../../domain/days.ts';
import { kcalMin, load } from '../../domain/effort.ts';
import { dayKey } from '../../domain/format.ts';
import { LEVELS, shift } from '../../domain/level.ts';
import { WARNING, where } from '../../domain/moment.ts';
import { DEAF, insert, OPEN, surpriseOf } from '../../domain/surprise.ts';
import type { Feel } from '../../domain/progress.ts';
import { finish } from '../../domain/coach.ts';
import { half } from '../../domain/progress.ts';
import type { Session } from '../../domain/saved.ts';
import type { Shape } from '../../domain/shape.ts';
import type { Pace } from '../../domain/week.ts';
import type { Leg, Workout } from '../../domain/workout.ts';
import { goal, HARD, total, tough } from '../../domain/workout.ts';
import { sync } from '../account/sync.ts';
import { awake } from '../belt/awake.ts';
import { halt, want } from '../belt/control.ts';
import { belt, isMoving } from '../belt/state.ts';
import { go } from '../nav/state.ts';
import { addDay, change, keep, mark, patch, sinceSaved } from '../storage/save.ts';
import { me } from '../storage/state.ts';
import type { Run } from './state.ts';
import { runs } from './state.ts';
import { beep, prepare, speak } from './voice.ts';

const current = () => runs.getState().run, edit = (x: Partial<Run>) => { const run = current(); if (run) runs.setState({ run: { ...run, ...x } }); };
// Al trabajar y al entrenar se elige por separado.
export const isAuto = (desk: boolean) => desk ? me().autod : me().auto;
export function toggleAuto(desk: boolean) { const on = !isAuto(desk); edit({ done: -1 }); change(desk ? { autod: on } : { auto: on }); tick(); }

function tell(run: Run, text: string) {
  runs.setState({ said: text });
  if (run.work.desk) { if (me().bip) beep(); } else if (me().snd) speak(text);   // trabajando nunca habla: puedes estar en una llamada
}

// Kilos del chaleco para la próxima sesión, y si la cuesta se ajusta a él. Cada una empieza sin él y vuelve a preguntar.
export const wear = (vest: number) => { runs.setState(vest ? { vest } : { vest, eased: null }); };
export const pickShape = (shape: Shape) => { runs.setState({ shape }); };
export const lengthen = (more: number) => { runs.setState({ more }); };
export const easeSlope = (eased: boolean) => { runs.setState({ eased }); };

// i: qué sesión del plan es. custom: un entreno pegado.
export function begin(work: Workout, { i = me().i, custom = false }: { i?: number; custom?: boolean } = {}) {
  prepare(); void awake(); belt.setState({ pickAny: false }); const { vest } = runs.getState();
  runs.setState({ said: '', vest: 0, eased: null, more: 0, shape: 'down', run: { work, ...vest && { vest }, start: Date.now(), p: [], real: false, el: 0, sec: 0, km: 0, up: 0, kcal: 0, steps: 0, counts: false, loose: null, last: Date.now(), seg: -1, warned: -1, custom, i, paused: false } });
  tick(); keep();
}

const plus = (a: Day, b: Day) => Object.fromEntries(FIELDS.map(f => [f, a[f] + b[f]])) as unknown as Day;
export function tick() {
  const old = current(); if (!old || old.over) return;
  const now = Date.now(), { linked, live, lastPacket } = belt.getState(), { t } = old.work, run = { ...old };
  const still = linked && live.kmh === 0; run.still = still ? run.still || now : 0;
  run.idle = still && (run.el < 1 || now - run.still > 3000);   // la banda está parada: el cronómetro espera
  const dt = run.paused || run.idle ? 0 : Math.max(0, Math.min((now - run.last) / 1000, total(t) * 60 - run.el));   // el reloj del móvil puede atrasarse
  run.el += dt; run.sec += dt; run.last = now;
  const { index, start } = where(t, run.el), leg = t[Math.min(index, t.length - 1)] as Leg, next = t[index + 1];

  // Se cuenta con lo que marca la cinta; sin conexión, con lo que toca en el tramo.
  const real = linked && (live.kmh ?? 0) > 0 && now - lastPacket < 6000, k = real ? live.kmh ?? leg[1] : leg[1], c = real ? live.inc ?? leg[2] : leg[2], { kg } = me();
  const d: Day = { s: dt, km: k * dt / 3600, up: k * dt / 3.6 * Math.sin(Math.atan(c / 100)), k: kg ? kcalMin(k, c, kg, run.vest) * dt / 60 : 0, steps: 0 };
  run.km += d.km; run.up += d.up; run.kcal += d.k; run.real ||= real;
  const q: Pace = [run.p.length ? Math.round(run.sec) : 0, Math.round(k * 10) / 10, Math.round(c)], z = run.p.at(-1);   // cambios de ritmo, con 5 s de margen
  if (dt && run.p.length < 1000 && (!z || (q[1] !== z[1] || q[2] !== z[2]) && q[0] - z[0] >= 5)) run.p = [...run.p, q];
  if (!belt.getState().wanted && dt) { addDay(d); run.loose = plus(run.loose ?? EMPTY, d); }   // sin cinta conectada, el día se apunta con lo previsto

  // Cambios automáticos: una orden por tramo, con la banda ya en marcha. Si luego cambias algo a mano, se respeta.
  if (still) { run.done = -1; run.since = 0; } else if ((live.kmh ?? 0) > 0 && linked) run.since = run.since || now;
  const send = index < t.length && isAuto(!!run.work.desk) && !run.paused && isMoving(belt.getState()) && !!run.since && now - run.since > 2500 && run.done !== index;
  if (send) { run.done = index; run.at = now; }
  const entered = index < t.length && index !== run.seg, warn = !!next && !run.paused && run.warned !== index && Math.ceil(start + leg[0] * 60 - run.el) <= WARNING;
  if (entered) run.seg = index;
  if (warn) run.warned = index;
  const gift = run.asked || run.paused || run.idle || !real ? null : surpriseOf(run, load(me().kg, run.vest)), offered = !!gift && run.el >= gift.at;   // una por sesión, y solo con la cinta conectada y en marcha
  if (offered) { run.asked = true; if (run.el < gift.at + OPEN) run.offer = { ...gift, until: run.el + OPEN }; }
  if (run.offer && run.el >= run.offer.until) delete run.offer;
  runs.setState({ run });
  if (sinceSaved() > 4000) keep();
  if (index >= t.length) { end(); return; }
  if (send) want(leg[1], leg[2]);
  if (entered) tell(run, `Ahora, ${goal(leg)}`);
  if (warn) tell(run, `En diez segundos, ${goal(next)}`);
  if (offered && run.offer) tell(run, run.offer.said);
}
// La respuesta a la sorpresa. Al aceptar se mete en la sesión y la cinta cambia ya; al acabar sigue lo que tocaba.
export function answerOffer(yes: boolean) {
  const run = current(); if (!run?.offer || yes && run.el < run.offer.until - OPEN + DEAF) return; const { offer, ...rest } = run, { leg, kind } = offer, put = (t: readonly Leg[]) => insert(t, run.el, leg);
  if (!yes) { runs.setState({ run: rest }); keep(); return; }
  runs.setState({ run: { ...rest, taken: kind, work: { ...run.work, t: put(run.work.t), more: (run.work.more ?? 0) + leg[0] }, ...run.plan && { plan: put(run.plan) }, at: Date.now() } }); keep(); want(leg[1], leg[2]); tick();
}

// Pausar detiene también la banda; para seguir hay que arrancarla.
export function togglePause() {
  const run = current(); if (!run) return;
  edit({ paused: !run.paused }); tick();
  const { control, live } = belt.getState(); if (!run.paused && control && live.kmh !== 0) void halt('pause');
}
export function skip() {
  const run = current(); if (!run) return;
  let a = 0; for (const x of run.work.t) { a += x[0] * 60; if (a > run.el) break; }
  edit({ el: a }); tick();
}
// Sube o baja de nivel lo que queda de sesión, a partir del tramo de ahora. La cinta solo recibe la orden si este tramo cambia.
export function setLevel(to: number) {
  const run = current(); if (!run || run.over) return;
  const plan = run.plan ?? run.work.t, { index } = where(plan, run.el), old = run.work.t[index], t = [...run.work.t.slice(0, index), ...shift(plan, to, load(me().kg, run.vest)).slice(index)], leg = t[index];
  edit({ plan, level: to, work: { ...run.work, t }, at: Date.now() }); keep();
  if (leg && old && (leg[1] !== old[1] || leg[2] !== old[2])) want(leg[1] === old[1] ? undefined : leg[1], leg[2]);
  runs.setState({ said: `Nivel ${(LEVELS[to] ?? '').toLowerCase()}` }); tick();
}
export function end() {
  const run = current(); if (!run || run.over) return;
  edit({ over: true }); if (run.el >= total(run.work.t) * 60) tell(run, 'Entreno terminado. Buen trabajo.');
  keep();
}

function close() { runs.setState({ run: null }); keep(); go('train'); void sync(); }
export function save(r: Feel) {
  const run = current(); if (!run) return;
  const { work } = run, now = me(), ok = half(run), desk = !!work.desk, round = Math.round;
  const entry: Session = { d: Date.now(), a: run.start, n: work.n, s: round(run.sec), km: round(run.km * 1000) / 1000, up: round(run.up), steps: round(run.steps), k: round(run.kcal), r, ...work.id && { id: work.id }, desk, ok, hard: !desk && ok && tough(work.t, load(now.kg, run.vest)) >= HARD, m: run.real, by: now.dev, p: run.p, ...run.vest && { v: run.vest } };
  patch({ ...finish(now, run, r, new Date()), log: [...now.log, entry] });
  mark('log', entry.d); if (run.loose) mark('days', `${now.dev}/${dayKey()}`);
  close();
}
export function discard() { const run = current(); if (run?.loose) addDay(run.loose, -1); close(); }

export function init() {
  setInterval(tick, 500);
  belt.subscribe((s, old) => { if (document.hidden && s.lastPacket !== old.lastPacket) tick(); });   // con la ventana tapada el navegador frena los relojes, pero no los mensajes de la cinta
}
