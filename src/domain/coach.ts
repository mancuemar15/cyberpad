// Qué conviene hoy, para entrenar y para trabajar, según el día y lo hecho en la semana. Son reglas fijas, no IA, y solo aconseja: docs/adr/0017.
import type { AllDays } from './days.ts';
import { dayOf } from './days.ts';
import { load, zoneOf } from './effort.ts';
import { dayKey } from './format.ts';
import { GOAL, stepsIn, stepsPerMinute, stride } from './goal.ts';
import { clamp, LIMIT } from './limits.ts';
import { build, HARD_DAYS, LONG, sameAsBefore, SESSIONS, WALK } from './plan.ts';
import type { Done, Feel, Plan } from './progress.ts';
import { answer, half, HARDNESS, STEEPNESS } from './progress.ts';
import { MINUTES } from './desk.ts';
import type { Session } from './saved.ts';
import { legsOf } from './week.ts';
import type { Leg } from './workout.ts';

export interface Coached extends Plan { log: readonly Session[]; marks: string }
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], BASE = 0, FRIDAY = 4, SATURDAY = 5;
const DUE = [0, 1, 1, 2, 2, 2, 2], HARDS = 2, STRENGTHS = 2;   // días duros que tocan hasta cada día: martes y jueves
const EVENING = 20;                                        // a partir de esta hora ya no se aconseja caminar trabajando

export const weekday = (d: Date) => (d.getDay() + 6) % 7;   // el lunes es 0
const midnight = (d: Date, add = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + add);
const monday = (d: Date, back = 0) => midnight(d, -weekday(d) - back * 7), daysApart = (a: Date, b: Date) => Math.round((+midnight(b) - +midnight(a)) / 864e5);

// Lo que la cinta no puede saber. F: fuerza en casa, con los kilos del chaleco si se llevó. L: la ruta larga hecha fuera. Una de cada por día:
// «2027-01-06F,2027-01-08F7,2027-01-09L».
export type Mark = 'F' | 'L';
export const VEST = [0, 6, 7, 8, 9, 10] as const, MARKS = /^(\d{4}-\d\d-\d\d(F([6-9]|10)?|L)(,\d{4}-\d\d-\d\d(F([6-9]|10)?|L))*)?$/;
const list = (marks: string) => marks ? marks.split(',').map(text => ({ text, key: text.slice(0, 10), kind: text[10] as Mark, kg: Number(text.slice(11)) })) : [], KEEP = 200;
const find = (marks: string, kind: Mark, d: Date) => list(marks).find(x => x.kind === kind && x.key === dayKey(d));
export const hasMark = (marks: string, kind: Mark, d: Date) => !!find(marks, kind, d), vestOn = (marks: string, d: Date) => find(marks, 'F', d)?.kg ?? 0;
export const addMark = (marks: string, kind: Mark, d: Date, kg = 0) => hasMark(marks, kind, d) ? marks : [...list(marks).map(x => x.text), `${dayKey(d)}${kind}${kg || ''}`].slice(-KEEP).join(',');
export const removeMark = (marks: string, kind: Mark, d: Date) => list(marks).filter(x => x.kind !== kind || x.key !== dayKey(d)).map(x => x.text).join(',');

// Cuánto chaleco en la próxima fuerza: el de la última vez y, tras dos días iguales, un kilo más.
export function adviseVest(marks: string): VestAdvice {
  const [last, before] = list(marks).filter(x => x.kind === 'F').reverse(), cue = 'repeticiones sin esfuerzo, ponte 6 kg.';
  if (!last?.kg) return { kg: 0, why: last ? `La última vez, sin chaleco. Si hiciste 12 ${cue}` : `Empieza sin chaleco. Cuando hagas 12 ${cue}` };
  const up = before?.kg === last.kg && last.kg < (VEST.at(-1) ?? 0); return up ? { kg: last.kg + 1, why: `Llevas dos días con ${last.kg} kg: hoy, ${last.kg + 1}.` } : { kg: last.kg, why: `La última vez, ${last.kg} kg.` };
}
// En la cinta es lo último: pesa lo que uno o dos puntos de cuesta. Solo conviene en un día duro en el que responder «Fácil» ya no sube nada.
export function topped({ off, seed, steep }: Plan, i: number) {
  const hard = steep ?? off, top = (x: number) => build(i, off, seed, x).t.map(y => y[2]); return HARD_DAYS.includes(i % 5) && Math.max(...top(hard)) === LIMIT.inc[1] && top(hard).join() === top(hard + 1).join();
}
export interface VestAdvice { kg: number; why: string }      // kg 0: no hace falta
export function adviseLoad(me: Coached, plan: Plan, i: number, now: Date): VestAdvice {
  const no = (why: string) => ({ kg: 0, why }), d = i % 5, most = VEST.at(-1) ?? 0;
  if (d === LONG) return no('La ruta larga ya cansa por lo que dura.'); if (!HARD_DAYS.includes(d)) return no('Es una sesión suave.');
  if (Math.floor(i / 5) % 4 === 3) return no('Es semana de descarga.'); if (tooSoon(me, now)) return no('Tu último día duro fue hace menos de dos días.'); if (!topped(plan, i)) return no('Aún puedes subir la cuesta, que consigue lo mismo sin cargar peso.');
  const last = me.log.findLast(x => x.hard && x.v && x.p?.some(q => q[2] >= LIMIT.inc[1])), kg = last?.v; if (!kg) return { kg: VEST[1], why: 'Ya no hay más cuesta que subir: toca sumar peso.' };
  return last.r === 1 && kg < most ? { kg: kg + 1, why: `Con ${kg} kg te pareció fácil.` } : { kg, why: `Ya no hay más cuesta que subir. La última vez, ${kg} kg.` };
}
// La misma sesión con chaleco y el mismo esfuerzo: baja la cuesta lo que pesan los kilos que no tocaban (due son los que sí).
export function ease(t: readonly Leg[], kg: number, vest: number, due: number): readonly Leg[] {
  const extra = load(kg, vest) / load(kg, due); return extra <= 1 ? t : t.map(([m, k, inc]): Leg => [m, k, Math.max(0, Math.round(((.1 + 1.8 * inc / 100) / extra - .1) / 1.8 * 100))]);
}
// Lo que se pregunta al elegir los kilos: si bajar la cuesta máxima de from a to. advised: lo recomendado es bajarla.
export interface Offer { t: readonly Leg[]; from: number; to: number; advised: boolean }
export function offerEase(t: readonly Leg[], kg: number, vest: number, due: number): Offer | null {
  if (!kg || !vest) return null;
  const top = (x: readonly Leg[]) => Math.max(0, ...x.map(y => y[2])), less = ease(t, kg, vest, due), advised = top(less) < top(t), eased = advised ? less : ease(t, kg, vest, 0);
  return top(eased) < top(t) ? { t: eased, from: top(t), to: top(eased), advised } : null;
}
export function sayVest(tip: VestAdvice, kg: number, vest: number, offer: Offer | null, eased: boolean) {
  if (!vest) return tip.kg ? tip.why : `${tip.why} Si te apetece llevarlo, elige los kilos.`; if (!kg) return 'Pon tu peso en Ajustes para ajustar la cuesta.'; if (!offer) return 'La cuesta no cambia.';
  if (eased) return tip.kg && offer.advised ? `Te costará lo mismo que con ${tip.kg} kg.` : 'Te costará lo mismo que sin chaleco.'; return offer.advised ? 'Te costará más de lo previsto.' : 'Te costará más que sin él: es lo que toca.';
}

// Qué sesión del plan es. Una ruta o un reto vale por un día duro, o por la larga si es fin de semana. ANY: dura, pero no una de las dos del plan.
const ANY = -1;
function kindOf(x: Session) {
  if (!x.ok || x.desk) return null;
  const d = SESSIONS.findIndex(s => s.n === x.n); if (d >= 0) return d;
  return x.id && (!x.hard || weekday(new Date(x.d)) >= SATURDAY) ? LONG : x.hard ? ANY : BASE;
}
export interface WeekState { done: ReadonlySet<number>; hards: number; trained: number; strength: number }
export function weekState({ log, marks }: Coached, now: Date, back = 0): WeekState {
  const from = monday(now, back), to = monday(now, back - 1), done = new Set<number>(), mine = list(marks).filter(x => x.key >= dayKey(from) && x.key < dayKey(to)); let hards = 0, trained = 0;
  for (const x of log) if (x.d >= +from && x.d < +to) {
    let d = kindOf(x); if (d === null) continue;
    trained++; if (d === ANY) d = done.has(1) ? 3 : 1;
    if (HARD_DAYS.includes(d)) hards++;
    done.add(d);
  }
  for (const x of mine) if (x.kind === 'L') { trained++; done.add(LONG); }
  return { done, hards, trained, strength: mine.filter(x => x.kind === 'F').length };
}

// En qué semana del plan estás. Cada semana de calendario usa una; la siguiente solo sube si la anterior salió bien. Si no, se repite.
const enough = (w: WeekState, block: number) => block === 3 ? w.trained > 0 : w.hards >= HARDS || w.hards === 1 && w.trained >= 3;
function place(me: Coached, now: Date): { plan: Plan; again: boolean } {
  const { i, off, seed, steep } = me, block = Math.floor(i / 5), plan = { i, off, seed, steep }; if (weekState(me, now).trained) return { plan, again: false };
  const back = [1, 2, 3, 4, 5, 6, 7, 8].find(n => weekState(me, now, n).trained); if (!back) return { plan, again: false };
  const start = { ...plan, i: block * 5 }; if (back > 1 || !enough(weekState(me, now, 1), block)) return { plan: start, again: true };
  return { again: false, plan: block < 3 ? { ...plan, i: (block + 1) * 5 } : { i: 0, seed: seed + 1, off: clamp(off + 1, HARDNESS), steep: steep === null ? null : clamp(steep + 1, STEEPNESS) } };
}
export const planAt = (me: Coached, now: Date) => place(me, now).plan;

// go: la sesión d. strength: fuerza en casa. rest: descanso. done: por hoy ya está. again: esta semana del plan se repite.
export interface Advice { kind: 'go' | 'strength' | 'rest' | 'done'; d: number; why: string; again: boolean }
export function advise(me: Coached, now: Date): Advice {
  const week = weekState(me, now), day = weekday(now), { done, hards, strength } = week, { again } = place(me, now), strong = hasMark(me.marks, 'F', now);
  const today = me.log.some(x => kindOf(x) !== null && daysApart(new Date(x.d), now) === 0) || hasMark(me.marks, 'L', now);
  const lastHard = me.log.findLast(x => kindOf(x) !== null && (x.hard === true || HARD_DAYS.includes(kindOf(x) ?? BASE))), fresh = !lastHard || daysApart(new Date(lastHard.d), now) >= 2;
  const say = (kind: Advice['kind'], why: string, d = BASE): Advice => ({ kind, d, why, again }), tomorrow = () => say('done', `Mañana, ${nameOf(advise(me, midnight(now, 1)))}.`);
  if (today) return tomorrow();
  if (day >= SATURDAY) {
    if (done.has(LONG)) return say('rest', 'Ya tienes hecha la semana.');
    return fresh || day > SATURDAY ? say('go', 'Es fin de semana y te falta la ruta larga.', LONG) : say('rest', 'Ayer fue un día duro. La ruta larga, mañana.');
  }
  if (fresh && hards < (DUE[day] ?? 0)) {
    const count = `${hards} de ${HARDS} esta semana.`, planned = (day === 1 || day === 3) && hards === (DUE[day] ?? 0) - 1;
    return say('go', planned ? `${DAYS[day] ?? ''}, día duro. Llevas ${count}` : `Día duro: llevas ${count}`, done.has(1) ? 3 : 1);
  }
  if (strong) return tomorrow();
  const why = hards >= HARDS ? 'Los días duros ya están hechos: hoy,' : !fresh ? 'Tu último día duro fue ayer: hoy,' : '';
  if (!done.has(BASE)) return say('go', why ? `${why} suave.` : day === 0 ? 'Lunes suave, para llegar con fuerzas al martes.' : 'Hoy, suave.', BASE);
  if (strength < STRENGTHS) { const count = `Llevas ${strength} de ${STRENGTHS} esta semana.`; return say('strength', day === 2 && !fresh && hards === 1 && weekday(new Date(lastHard.d)) === 1 ? `Entre días duros, fuerza. ${count}` : why ? `${why} fuerza. ${count}` : `Hoy, fuerza. ${count}`); }
  if (day === FRIDAY && !done.has(LONG)) return say('rest', 'La ruta larga, el fin de semana. Si no vas a poder, hazla hoy.');
  return done.has(WALK) ? say('rest', 'Ya tienes hecho lo de hoy.') : say('go', why ? `${why} suave.` : 'Hoy, suave.', WALK);
}
export const nameOf = ({ kind, d }: Advice) => kind === 'go' ? SESSIONS[d as 0].n : kind === 'strength' ? 'fuerza en casa' : 'descanso';

// Si conviene alargar la sesión. Una semana sin entrenar se compensa con rato, no con dureza; tras un parón largo, menos.
export interface MoreAdvice { min: number; why: string }
export function adviseMore(me: Coached, now: Date): MoreAdvice {
  const day = weekday(now), none = 'Esta semana aún no has entrenado.'; if (weekState(me, now).trained) return { min: 0, why: 'Esta semana ya has entrenado.' }; if (day < 2) return { min: 0, why: 'La semana acaba de empezar.' };
  return [1, 2].some(n => weekState(me, now, n).trained) ? { min: day >= SATURDAY ? 30 : 15, why: `${none} Recupera tiempo, no dureza.` } : { min: 15, why: `${none} Para volver, poco a poco.` };
}
export const sayMore = (tip: MoreAdvice, more: number, i: number) => !more ? tip.why : more < 0 ? 'La versión corta: cuenta igual para la semana.' : sameAsBefore(i) ? 'Los minutos de más van al mismo ritmo.' : 'Los minutos de más van suaves, al final.';
// Lo elegido para hoy en pocas palabras o, si no se ha elegido nada, lo que se propone. total: los minutos de la sesión.
export function sayFit(time: MoreAdvice, vest: VestAdvice, total: number, more: number, kg: number) {
  const say = (x: (string | false)[]) => x.filter(Boolean).join(' y '), first = (x: string) => x.charAt(0).toUpperCase() + x.slice(1), chosen = say([more !== 0 && `${total} min`, kg > 0 && `chaleco de ${kg} kg`]), tip = say([time.min > 0 && `${time.min} min más`, vest.kg > 0 && `chaleco de ${vest.kg} kg`]);
  return chosen ? first(chosen) : tip ? `¿${first(tip)}?` : 'Más tiempo o chaleco';
}

// Cuánto caminar trabajando para llegar al objetivo con lo que queda de día. h: qué cuesta máxima, de las de Trabajar. En día duro, en llano.
export interface WorkAdvice { min: number; h: number; title: string; why: string }
export function adviseWork(me: Coached, now: Date, steps: number, kmh: number): WorkAdvice | null {
  if (weekday(now) >= SATURDAY || now.getHours() >= EVENING) return null;
  const train = advise(me, now), { i, off, seed, steep } = planAt(me, now), go = train.kind === 'go', later = go ? stepsIn(build(Math.floor(i / 5) * 5 + train.d, off, seed, steep).t, me.log) : 0, left = GOAL - steps - later;
  const none = (why: string): WorkAdvice => ({ min: 0, h: 0, title: 'No te hace falta', why }), total = '10.000 pasos'; if (steps >= GOAL) return none(`Ya tienes los ${total} de hoy.`); if (left <= 0) return none(`Con el entreno llegas a ${total}.`);
  const need = left / (stepsPerMinute(kmh) * stride(me.log)), most = MINUTES.at(-1) ?? 0, min = MINUTES.find(x => x >= need) ?? most, h = go && HARD_DAYS.includes(train.d) ? 0 : 1;
  const why = need > most ? `Te acerca a los ${total}.` : `${go ? 'Con el entreno' : 'Así'} llegas a ${total}.`;
  return { min, h, title: h ? `${min} min, hasta el 6\u00a0%` : `${min} min en llano`, why };
}

// Dónde queda el plan al terminar: la respuesta ajusta la dureza y la semana queda empezada. Trabajar o dejarlo a medias no lo mueven.
export function finish(me: Coached, run: Done, feel: Feel, now: Date): Plan {
  const { i, off, seed, steep } = me; if (run.work.desk || !half(run)) return { i, off, seed, steep };
  return settle(answer(planAt(me, now), run, feel), { ...me, log: [...me.log, asSession(run, now)] }, now);
}
// La ruta larga se ha hecho en la calle o en el monte: cuenta para la semana, sin apuntar kilómetros que la cinta no ha medido.
export const outdoors = (me: Coached, now: Date): Plan & { marks: string } => { const marks = addMark(me.marks, 'L', now); return { ...settle(planAt(me, now), { ...me, marks }, now), marks }; };
// i guarda la semana del plan y la primera sesión que le falta, como antes.
function settle(plan: Plan, me: Coached, now: Date): Plan { const { done } = weekState(me, now), next = [0, 1, 2, 3, 4].find(d => !done.has(d)) ?? LONG; return { ...plan, i: Math.floor(plan.i / 5) * 5 + next }; }
// Un entreno exigente el mismo día o al siguiente de otro duro.
export const tooSoon = (me: Coached, now: Date) => { const x = me.log.findLast(y => kindOf(y) !== null && (y.hard === true || HARD_DAYS.includes(kindOf(y) ?? BASE))); return !!x && daysApart(new Date(x.d), now) < 2; };

// Cómo va la semana contando la sesión que se acaba de hacer.
export function sayResult(me: Coached, run: Done, now: Date) {
  if (run.work.desk) return ''; if (!half(run)) return 'Es menos de la mitad, así que no cuenta para la semana.';
  const x = { ...asSession(run, now) }, d = kindOf(x), { hards } = weekState({ ...me, log: [...me.log, x] }, now);
  return d === LONG ? 'La ruta larga de la semana, hecha.' : d === ANY || HARD_DAYS.includes(d ?? BASE) ? `Llevas ${hards} de ${HARDS} días duros esta semana.` : '';
}
const asSession = ({ work, sec }: Done, now: Date): Session => ({ d: +now, s: sec, n: work.n, ok: true, ...work.id && { id: work.id, hard: true } });

export interface Month { hards: number; longs: number; strength: number; reached: number; from: number; to: number }   // from y to: la cuesta de los días duros, al principio y ahora
export function monthOf(me: Coached & AllDays, now: Date): Month {
  const first = new Date(now.getFullYear(), now.getMonth(), 1), month = dayKey(first).slice(0, 7), log = me.log.filter(x => x.d >= +first && x.d <= +now), marks = list(me.marks).filter(x => x.key.startsWith(month));
  const hard = log.filter(x => { const d = kindOf(x); return d !== null && (d === ANY || HARD_DAYS.includes(d)); }), slopes = hard.map(x => { const t = legsOf(x).filter(y => y[0] >= 1 && zoneOf(y[1], y[2]) !== 'easy'), time = t.reduce((a, y) => a + y[0], 0); return time ? Math.round(t.reduce((a, y) => a + y[0] * y[2], 0) / time) : 0; }).filter(Boolean);   // de media: la forma elegida no es progreso
  const reached = Array.from({ length: now.getDate() }, (_, j) => dayOf(me, dayKey(new Date(now.getFullYear(), now.getMonth(), j + 1))).steps).filter(x => x >= GOAL).length;
  return { hards: hard.length, longs: log.filter(x => kindOf(x) === LONG).length + marks.filter(x => x.kind === 'L').length, strength: marks.filter(x => x.kind === 'F').length, reached, from: slopes[0] ?? 0, to: slopes.at(-1) ?? 0 };
}
export const sayMonth = ({ from, to }: Month) => to > from && from ? `Tus cuestas han pasado del ${from} al ${to}\u00a0%.` : '';
