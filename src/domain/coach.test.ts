import { describe, expect, test } from 'vitest';
import { addMark, advise, adviseLoad, adviseMore, adviseVest, adviseWork, ease, finish, hasMark, monthOf, offerEase, outdoors, planAt, removeMark, sayFit, sayMonth, sayMore, sayResult, sayVest, topped, vestOn, weekState } from './coach.ts';
import type { Coached } from './coach.ts';
import { met } from './effort.ts';
import { build, SESSIONS } from './plan.ts';
import type { Session } from './saved.ts';

// Semana del lunes 4 al domingo 10 de enero de 2027. Los entrenos, por la tarde.
const at = (day: number, hour = 9) => new Date(2027, 0, day, hour), [BASE, HILLS, INTERVALS, LONG] = [0, 1, 3, 4];
const did = (day: number, d: number, x: Partial<Session> = {}): Session => ({ d: +at(day, 19), s: 2400, n: SESSIONS[d]!.n, ok: true, hard: [1, 3].includes(d), ...x });
const me = (log: Session[] = [], x: Partial<Coached> = {}): Coached => ({ i: 0, off: 0, seed: 7, steep: null, marks: '', log, ...x }), tip = (day: number, log: Session[] = [], x: Partial<Coached> = {}) => { const { kind, d, why } = advise(me(log, x), at(day, 15)); return { kind, d, why }; };

describe('qué entrenar, según el día', () => {
  test('una semana seguida al pie de la letra', () => {
    expect(tip(4)).toMatchObject({ kind: 'go', d: BASE, why: 'Lunes suave, para llegar con fuerzas al martes.' });
    expect(tip(5, [did(4, BASE)])).toMatchObject({ kind: 'go', d: HILLS, why: 'Martes, día duro. Llevas 0 de 2 esta semana.' });
    expect(tip(6, [did(4, BASE), did(5, HILLS)])).toMatchObject({ kind: 'strength', why: 'Entre días duros, fuerza. Llevas 0 de 2 esta semana.' });
    const four = [did(4, BASE), did(5, HILLS), did(7, INTERVALS)], marks = '2027-01-06F';
    expect(tip(7, four.slice(0, 2), { marks })).toMatchObject({ kind: 'go', d: INTERVALS, why: 'Jueves, día duro. Llevas 1 de 2 esta semana.' });
    expect(tip(8, four, { marks })).toMatchObject({ kind: 'strength', why: 'Los días duros ya están hechos: hoy, fuerza. Llevas 1 de 2 esta semana.' });
    expect(tip(9, four, { marks: `${marks},2027-01-08F` })).toMatchObject({ kind: 'go', d: LONG, why: 'Es fin de semana y te falta la ruta larga.' });
    expect(tip(10, [...four, did(9, LONG)], { marks })).toMatchObject({ kind: 'rest', why: 'Ya tienes hecha la semana.' });
  });
  test('si el martes no salió, pasa al miércoles, descansa el jueves y remata el viernes', () => {
    expect(tip(6, [did(4, BASE)])).toMatchObject({ kind: 'go', d: HILLS, why: 'Día duro: llevas 0 de 2 esta semana.' }); const log = [did(4, BASE), did(6, HILLS)];
    expect(tip(7, log)).toMatchObject({ kind: 'strength', why: 'Tu último día duro fue ayer: hoy, fuerza. Llevas 0 de 2 esta semana.' }); expect(tip(8, log)).toMatchObject({ kind: 'go', d: INTERVALS });
  });
  test('nunca dos días duros seguidos, pase lo que pase', () => { for (let day = 4; day <= 10; day++) for (const d of [HILLS, INTERVALS]) { const x = tip(day, [did(day - 1, d)]); expect(x.kind === 'go' && [1, 3].includes(x.d), `día ${day}`).toBe(false); } });
  test('no acumula deuda: sin nada hecho, el viernes pide un día duro y el fin de semana, la larga', () => { expect(tip(8)).toMatchObject({ kind: 'go', d: HILLS }); expect(tip(9)).toMatchObject({ kind: 'go', d: LONG }); });
  test('si el lunes no salió, la base va entre los dos duros', () => { expect(tip(6, [did(5, HILLS)])).toMatchObject({ kind: 'go', d: BASE, why: 'Tu último día duro fue ayer: hoy, suave.' }); });
  test('el sábado, tras un viernes duro, la larga espera al domingo', () => { expect(tip(9, [did(8, HILLS)])).toMatchObject({ kind: 'rest', why: 'Ayer fue un día duro. La ruta larga, mañana.' }); expect(tip(10, [did(8, HILLS)])).toMatchObject({ kind: 'go', d: LONG }); });
  test('el viernes, con todo hecho, avisa de la larga', () => { expect(tip(8, [did(4, BASE), did(5, HILLS), did(7, INTERVALS)], { marks: '2027-01-04F,2027-01-06F' })).toMatchObject({ kind: 'rest', why: 'La ruta larga, el fin de semana. Si no vas a poder, hazla hoy.' }); });
  test('si ya has entrenado, dice qué viene mañana', () => { expect(tip(5, [did(4, BASE), did(5, HILLS, { d: +at(5, 12) })])).toMatchObject({ kind: 'done', why: 'Mañana, fuerza en casa.' }); expect(tip(6, [did(4, BASE), did(5, HILLS)], { marks: '2027-01-06F' })).toMatchObject({ kind: 'done', why: 'Mañana, Intervalos 3+3.' }); });
  test('un reto vale por un día duro, y una ruta en fin de semana por la larga; media sesión no cuenta', () => {
    expect(weekState(me([did(5, 0, { n: '4x4 en cuesta', id: 'r3', hard: true })]), at(6))).toMatchObject({ hards: 1 }); expect([...weekState(me([did(9, 0, { n: 'O Cebreiro 1', id: 'c1', hard: true })]), at(10)).done]).toEqual([LONG]);
    expect(weekState(me([did(5, HILLS, { ok: false }), did(5, 0, { n: 'Programar con IA', desk: true })]), at(6))).toMatchObject({ hards: 0, trained: 0 });
  });
});
describe('la dureza de cada semana', () => {
  const good = [did(4, BASE), did(5, HILLS), did(7, INTERVALS), did(9, LONG)];
  test('tras una semana buena sube la siguiente, y durante la semana no cambia', () => { expect(planAt(me(good), at(11)).i).toBe(5); expect(planAt(me(good), at(10)).i).toBe(0); expect(planAt(me([...good, did(11, BASE)], { i: 5 }), at(12)).i).toBe(5); });
  test('tras una floja, o una sin entrenar, se repite, y lo dice', () => { expect(planAt(me([did(5, HILLS)]), at(11)).i).toBe(0); expect(planAt(me(good), at(18)).i).toBe(0); expect(advise(me([did(5, HILLS)]), at(11)).again).toBe(true); expect(advise(me(good), at(11)).again).toBe(false); });
  test('después de la descarga empieza otra vuelta, un punto más dura', () => { expect(planAt(me([did(5, HILLS, { hard: false })], { i: 15, off: 1, steep: 2 }), at(11))).toMatchObject({ i: 0, off: 2, steep: 3, seed: 8 }); });
  test('la primera vez empieza por la semana en la que estaba', () => { expect(planAt(me([], { i: 12 }), at(11)).i).toBe(12); });
});
describe('marcas a mano', () => {
  test('se apuntan una vez al día y se pueden quitar', () => { const a = addMark('', 'F', at(6)), b = addMark(addMark(a, 'F', at(6, 20)), 'L', at(9)); expect(b).toBe('2027-01-06F,2027-01-09L'); expect(hasMark(b, 'F', at(6))).toBe(true); expect(removeMark(b, 'F', at(6))).toBe('2027-01-09L'); });
  test('la ruta larga hecha fuera cuenta en la semana', () => { expect([...weekState(me([], { marks: '2027-01-09L' }), at(10)).done]).toEqual([LONG]); expect(tip(10, [], { marks: '2027-01-09L' }).kind).toBe('rest'); });
});
describe('más tiempo', () => {
  const more = (day: number, log: Session[] = []) => adviseMore(me(log), at(day)).min, before = [did(-3, HILLS), did(-1, INTERVALS)];   // la semana anterior, entrenada
  test('si esta semana no se ha entrenado, lo propone desde el miércoles, y más en fin de semana', () => { expect([4, 5, 6, 7, 8, 9, 10].map(d => more(d, before))).toEqual([0, 0, 15, 15, 15, 30, 30]); expect(adviseMore(me(before), at(9)).why).toBe('Esta semana aún no has entrenado. Recupera tiempo, no dureza.'); });
  test('tras más de dos semanas sin entrenar, solo un poco más', () => { expect([more(9), more(7)]).toEqual([15, 15]); expect(adviseMore(me(), at(9)).why).toBe('Esta semana aún no has entrenado. Para volver, poco a poco.'); });
  test('si ya se ha entrenado, o la semana empieza, no hace falta', () => { expect(adviseMore(me([did(5, HILLS)]), at(9))).toEqual({ min: 0, why: 'Esta semana ya has entrenado.' }); expect(adviseMore(me(), at(4))).toEqual({ min: 0, why: 'La semana acaba de empezar.' }); expect(more(9, [{ ...did(5, HILLS), desk: true }])).toBe(15); });
  test('dice cómo son los minutos de más, y el plegable resume lo elegido o lo que se propone', () => {
    const no = { min: 0, why: 'x' }, yes = { min: 15, why: 'x' }, sin = { kg: 0, why: 'y' }, con = { kg: 6, why: 'y' }; expect([sayMore(yes, 0, HILLS), sayMore(yes, 15, HILLS), sayMore(yes, 15, LONG)]).toEqual(['x', 'Los minutos de más van suaves, al final.', 'Los minutos de más van al mismo ritmo.']);
    expect([sayFit(no, sin, 50, 0, 0), sayFit(yes, sin, 50, 0, 0), sayFit(no, con, 50, 0, 0), sayFit(yes, con, 50, 0, 0)]).toEqual(['Más tiempo o chaleco', '¿15 min más?', '¿Chaleco de 6 kg?', '¿15 min más y chaleco de 6 kg?']); expect([sayFit(yes, con, 65, 15, 0), sayFit(yes, con, 50, 0, 8), sayFit(yes, con, 65, 15, 8)]).toEqual(['65 min', 'Chaleco de 8 kg', '65 min y chaleco de 8 kg']);
  });
});
describe('el chaleco lastrado', () => {
  const vest = (marks: string) => adviseVest(marks);
  test('se apunta con la fuerza y se recuerda', () => { const a = addMark('', 'F', at(6), 7); expect(a).toBe('2027-01-06F7'); expect(hasMark(a, 'F', at(6))).toBe(true); expect(vestOn(a, at(6))).toBe(7); expect(vestOn('2027-01-06F', at(6))).toBe(0); expect(removeMark(a, 'F', at(6))).toBe(''); expect(weekState(me([], { marks: a }), at(7)).strength).toBe(1); });
  test('empieza sin él, repite el último peso y, tras dos días iguales, sube un kilo hasta 10', () => {
    expect(vest('')).toEqual({ kg: 0, why: 'Empieza sin chaleco. Cuando hagas 12 repeticiones sin esfuerzo, ponte 6 kg.' }); expect(vest('2027-01-04F,2027-01-06F')).toEqual({ kg: 0, why: 'La última vez, sin chaleco. Si hiciste 12 repeticiones sin esfuerzo, ponte 6 kg.' });
    expect(vest('2027-01-04F6')).toEqual({ kg: 6, why: 'La última vez, 6 kg.' }); expect(vest('2027-01-04F6,2027-01-06F6')).toEqual({ kg: 7, why: 'Llevas dos días con 6 kg: hoy, 7.' }); expect(vest('2027-01-04F10,2027-01-06F10')).toEqual({ kg: 10, why: 'La última vez, 10 kg.' });
  });
  test('en la cinta, primero la cuesta: solo se aconseja cuando un día duro ya no puede subir más', () => { expect(topped(me(), HILLS)).toBe(false); expect(topped(me([], { steep: 3 }), HILLS)).toBe(false); expect(topped(me([], { steep: 4 }), HILLS)).toBe(true); expect(topped(me([], { i: 10, steep: 6 }), 10 + INTERVALS)).toBe(true); expect(topped(me([], { steep: 6, off: 2 }), BASE)).toBe(false); });
  const walk = (x: Partial<Coached>, i: number, log: Session[] = [], day = 7) => adviseLoad(me(log, x), planAt(me(log, x), at(day)), i, at(day));
  test('en la cinta dice si conviene y por qué', () => {
    expect(walk({}, HILLS)).toEqual({ kg: 0, why: 'Aún puedes subir la cuesta, que consigue lo mismo sin cargar peso.' }); expect(walk({ steep: 6 }, HILLS)).toEqual({ kg: 6, why: 'Ya no hay más cuesta que subir: toca sumar peso.' });
    expect(walk({ steep: 6 }, BASE)).toEqual({ kg: 0, why: 'Es una sesión suave.' }); expect(walk({ steep: 6 }, LONG)).toEqual({ kg: 0, why: 'La ruta larga ya cansa por lo que dura.' }); expect(walk({ steep: 6 }, 15 + HILLS)).toEqual({ kg: 0, why: 'Es semana de descarga.' }); expect(walk({ steep: 6 }, HILLS, [did(5, INTERVALS)], 6)).toEqual({ kg: 0, why: 'Tu último día duro fue hace menos de dos días.' });
  });
  test('y luego sube un kilo si el último día duro con él, en el tope de cuesta, fue fácil', () => {
    const then = (x: Partial<Session>) => walk({ steep: 6 }, HILLS, [did(5, HILLS, { p: [[0, 3, 0], [360, 4, 14]], ...x })]);
    expect(then({ v: 7, r: 1 })).toEqual({ kg: 8, why: 'Con 7 kg te pareció fácil.' }); expect(then({ v: 7, r: 0 })).toEqual({ kg: 7, why: 'Ya no hay más cuesta que subir. La última vez, 7 kg.' }); expect(then({ v: 10, r: 1 }).kg).toBe(10); expect(then({ v: 9, r: 1, p: [[0, 4, 12]] }).kg).toBe(6);
  });
  test('ponérselo sin que toque baja la cuesta para que cueste lo mismo; si toca, no', () => {
    const t = [[3, 4, 1], [4, 4, 10], [4, 4, 14], [5, 4.8, 3], [2, 3, 0]] as const; expect(ease(t, 80, 8, 0).map(x => x[2])).toEqual([0, 9, 12, 2, 0]); expect(ease(t, 80, 8, 0).map(x => x.slice(0, 2))).toEqual(t.map(x => x.slice(0, 2)));
    for (const [, k, c] of t.slice(1, 4)) { const now = ease([[1, k, c]], 80, 8, 0)[0]!; expect(Math.abs(met(k, now[2], 1.1) / met(k, c) - 1)).toBeLessThan(.04); }
    expect(ease(t, 80, 6, 6)).toBe(t); expect(ease(t, 80, 6, 7)).toBe(t); expect(ease(t, 0, 8, 0)).toBe(t); expect(ease(t, 80, 10, 6)[2]![2]).toBe(13);
  });
  test('pregunta si ajustar la cuesta, con lo recomendado marcado', () => {
    const t = [[4, 4, 10], [4, 4, 14]] as const, ask = (kg: number, vest: number, due = 0) => { const x = offerEase(t, kg, vest, due); return x && { from: x.from, to: x.to, advised: x.advised }; };
    expect(ask(80, 8)).toEqual({ from: 14, to: 12, advised: true }); expect(ask(80, 6, 6)).toEqual({ from: 14, to: 13, advised: false }); expect(ask(80, 10, 6)).toEqual({ from: 14, to: 13, advised: true });
    expect([ask(80, 0), ask(0, 8), offerEase([[9, 4, 0]], 80, 8, 0)]).toEqual([null, null, null]);
  });
  test('y dice cuánto costará', () => {
    const no = { kg: 0, why: 'Es una sesión suave.' }, yes = { kg: 6, why: 'Con 7 kg te pareció fácil.' }, t = [[4, 4, 14]] as const, say = (tip: typeof no, kg: number, vest: number, eased: boolean) => sayVest(tip, kg, vest, offerEase(t, kg, vest, tip.kg), eased);
    expect(say(no, 80, 0, false)).toBe('Es una sesión suave. Si te apetece llevarlo, elige los kilos.'); expect(say(yes, 80, 0, false)).toBe('Con 7 kg te pareció fácil.'); expect(say(no, 0, 8, false)).toBe('Pon tu peso en Ajustes para ajustar la cuesta.'); expect(sayVest(no, 80, 8, null, false)).toBe('La cuesta no cambia.');
    expect(say(no, 80, 8, true)).toBe('Te costará lo mismo que sin chaleco.'); expect(say(no, 80, 8, false)).toBe('Te costará más de lo previsto.'); expect(say(yes, 80, 6, false)).toBe('Te costará más que sin él: es lo que toca.'); expect(say(yes, 80, 6, true)).toBe('Te costará lo mismo que sin chaleco.'); expect(say(yes, 80, 10, true)).toBe('Te costará lo mismo que con 6 kg.'); expect(say(yes, 80, 10, false)).toBe('Te costará más de lo previsto.');
  });
});
describe('cuánto caminar trabajando', () => {
  const work = (day: number, steps: number, log: Session[] = [], x: Partial<Coached> = {}) => adviseWork(me(log, x), at(day), steps, 2.4);
  test('lo que falta para 10.000 después del entreno, y en llano si toca día duro', () => { expect(work(5, 0, [did(4, BASE)])).toEqual({ min: 90, h: 0, title: '90 min en llano', why: 'Con el entreno llegas a 10.000 pasos.' }); expect(work(4, 0)).toEqual({ min: 60, h: 1, title: '60 min, hasta el 6\u00a0%', why: 'Con el entreno llegas a 10.000 pasos.' }); });
  test('sin entreno en la cinta, todo lo que falta, sin pasar de dos horas', () => { expect(work(6, 0, [did(4, BASE), did(5, HILLS)])).toMatchObject({ min: 120, why: 'Así llegas a 10.000 pasos.' }); expect(work(6, 5000, [did(4, BASE), did(5, HILLS)])).toMatchObject({ min: 60 }); });
  test('si ya llegas, lo dice; de noche y en fin de semana no aconseja trabajo', () => { expect(work(4, 10000)).toMatchObject({ min: 0, title: 'No te hace falta', why: 'Ya tienes los 10.000 pasos de hoy.' }); expect(work(4, 7000)).toMatchObject({ min: 0, why: 'Con el entreno llegas a 10.000 pasos.' }); expect(work(9, 0)).toBeNull(); expect(adviseWork(me(), at(4, 21), 0, 2.4)).toBeNull(); });
});
describe('al terminar y en el mes', () => {
  const run = (d: number, sec = 2400) => ({ work: build(d, 0, 7), sec, custom: false, i: d });
  test('dice cómo va la semana con esta sesión', () => { expect(sayResult(me([did(5, HILLS)]), run(INTERVALS), at(7))).toBe('Llevas 2 de 2 días duros esta semana.'); expect(sayResult(me(), run(LONG, 3600), at(9))).toBe('La ruta larga de la semana, hecha.'); expect(sayResult(me(), run(HILLS, 300), at(7))).toBe('Es menos de la mitad, así que no cuenta para la semana.'); expect(sayResult(me(), run(BASE), at(4))).toBe(''); });
  test('terminar apunta la semana y ajusta la dureza de su clase; trabajar o media sesión no mueven nada', () => {
    expect(finish(me(), run(BASE), 1, at(4))).toEqual({ i: 1, off: 1, seed: 7, steep: null }); expect(finish(me([did(4, BASE)], { i: 1 }), run(HILLS), 1, at(5))).toEqual({ i: 2, off: 0, seed: 7, steep: 1 });
    expect(finish(me([], { i: 3 }), run(HILLS, 300), 1, at(5))).toEqual({ i: 3, off: 0, seed: 7, steep: null }); expect(finish(me([], { i: 3 }), { ...run(0), work: { ...run(0).work, desk: true } }, 0, at(5)).i).toBe(3);
  });
  test('la primera sesión de una semana nueva deja guardada la subida, y la siguiente ya no sube', () => { const log = [did(4, BASE), did(5, HILLS), did(7, INTERVALS)], a = finish(me(log), run(BASE), 0, at(11)); expect(a.i).toBe(6); expect(planAt(me([...log, did(11, BASE)], a), at(12)).i).toBe(6); });
  test('la ruta larga hecha fuera cuenta y deja el plan donde toca, también al acabar las cuatro semanas', () => { expect(outdoors(me([did(4, BASE), did(5, HILLS)], { i: 2 }), at(9))).toEqual({ i: 2, off: 0, seed: 7, steep: null, marks: '2027-01-09L' }); expect(outdoors(me([did(5, HILLS)], { i: 15, steep: 2 }), at(16))).toMatchObject({ i: 0, off: 1, steep: 3, seed: 8 }); });
  test('cuenta el mes y cómo han subido las cuestas', () => {
    const steep = (day: number, inc: number) => did(day, HILLS, { p: [[0, 3, 0], [300, 4, inc], [2300, 2.5, 0]] }), all = { ...me([did(4, BASE), steep(5, 10), steep(12, 12), did(9, LONG)], { marks: '2027-01-06F,2026-12-30F' }), days: { '2027-01-05': { s: 60, km: 1, steps: 10200, up: 0, k: 0 }, '2027-01-06': { s: 60, km: 1, steps: 9000, up: 0, k: 0 } }, far: {} };
    expect(monthOf(all, at(15))).toEqual({ hards: 2, longs: 1, strength: 1, reached: 1, from: 10, to: 12 }); expect(sayMonth(monthOf(all, at(15)))).toBe('Tus cuestas han pasado del 10 al 12\u00a0%.'); expect(sayMonth({ hards: 1, longs: 0, strength: 0, reached: 0, from: 12, to: 12 })).toBe('');
  });
});
