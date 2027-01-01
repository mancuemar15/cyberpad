// Datos de ejemplo, siempre los mismos: seis semanas de sesiones, sus días y una ruta. Solo para el simulador y las capturas.
import { buildDesk } from '../src/domain/desk.ts';
import { kcalMin } from '../src/domain/effort.ts';
import { asGroup, routeId, toRoute } from '../src/domain/gpx.ts';
import { build } from '../src/domain/plan.ts';
import { buildRoute } from '../src/domain/routes.ts';
import { climb, km, tough } from '../src/domain/workout.ts';

const DEV = 'ejemplo001', KG = 74;
const key = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');

// Una subida inventada de 11 km con dos collados, para no publicar el recorrido de nadie.
function hike() {
  let lat = 42.71, lon = -6.98, ele = 742; const points = [[lat, lon, ele]];
  for (const [legs, grade, turn] of [[90, 4, .2], [150, 9, .9], [60, 13, -.7], [50, -5, 1.9], [120, 7, .4], [90, 15, -1.1], [40, 2, .1], [180, -8, 2.4], [170, -6, 3.1], [150, -3, 4.2]]) for (let i = 0; i < legs; i++) {
    const a = turn + Math.sin(i / 17) * .6; lat += Math.cos(a) * 9e-5; lon += Math.sin(a) * 12e-5; ele += grade / 10 + Math.sin(i / 7) * .25; points.push([lat, lon, ele]);
  }
  return toRoute({ name: 'Collado de las Águilas', points });
}

export function sample(now = Date.now()) {
  const { gap: _, ...route } = hike(), id = routeId(route), group = asGroup(id, route), log = [], days = {};
  const plan = [[0, 'p', 0], [1, 'p', 1], [3, 'd', 0], [4, 'p', 3], [6, 'r', 1]];
  for (let back = 41; back >= 0; back--) {
    const d = new Date(now - back * 864e5), week = 5 - Math.floor(back / 7), slot = plan.find(x => x[0] === (41 - back) % 7), rest = (back * 37 % 11) / 11;
    const walk = { s: 900 + rest * 1500, km: .9 + rest * 1.6, steps: 1500 + Math.round(rest * 2600), up: 6 + rest * 20, k: 55 + rest * 90 };
    if (slot && back * 13 % 9) {
      d.setHours(slot[1] === 'd' ? 11 : 19, 12 + back % 40, 0, 0); if (+d > now) continue;
      const w = slot[1] === 'p' ? build((week % 4) * 5 + slot[2], 0, 7) : slot[1] === 'd' ? buildDesk(0, 45, 2, back % 5) : buildRoute(week % 2 ? 'c1' : group.stages[0].id, 1, 0, [group]);
      let s = 0; const p = w.t.map(x => { const q = [s, x[1], x[2]]; s += Math.round(x[0] * 60); return q; }), k = w.t.reduce((a, x) => a + x[0] * kcalMin(x[1], x[2], KG), 0);
      log.push({ d: +d, a: +d - s * 1000 - 9e4, n: w.n, s, km: Math.round(km(w.t) * 1000) / 1000, up: Math.round(climb(w.t)), steps: Math.round(s * 1.75), k: Math.round(k), r: [0, 0, 1, 0, -1][back % 5], ...w.id && { id: w.id }, desk: !!w.desk, ok: true, hard: !w.desk && tough(w.t) >= 65, m: true, by: DEV, p });
      walk.s += s; walk.km += km(w.t); walk.up += climb(w.t); walk.steps += Math.round(s * 1.75); walk.k += k;
    }
    if (rest > .15 || walk.s > 2500) days[key(d)] = walk;
  }
  return { i: 6, off: 0, seed: 7, kg: KG, dev: DEV, names: { [DEV]: 'iPhone' }, log, days, seen: true, routes: { [id]: { at: now - 864e5 * 9, v: route } } };
}
