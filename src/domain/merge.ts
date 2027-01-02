// Junta otra copia con lo de aquí: la de la base de datos o una pegada a mano.
import type { Day, Days } from './days.ts';
import { EMPTY, FIELDS } from './days.ts';
import type { Clean, Me, Session, Setting } from './saved.ts';
import { isPref, sessionKey, SETTINGS } from './saved.ts';

export interface Pending { log: ReadonlySet<number>; days: ReadonlySet<string>; routes: ReadonlySet<string> }   // lo que falta por subir
// truth: viene de la base de datos y manda ella, salvo en lo que aún no se ha subido. running: hay una sesión en marcha.
// counting: la cinta está conectada aquí y ya se sabe por dónde van sus contadores.
export interface Context { truth: boolean; pending: Pending; running: boolean; counting: boolean }
// all: se ha podido aplicar todo. taken: ajustes que han cambiado.
export interface Merged { me: Me; all: boolean; taken: Setting[] }

// Por hora y, si coinciden al milisegundo, por aparato: así todos las ven igual.
const inOrder = (a: Session, b: Session) => a.d - b.d || (a.by ?? '').localeCompare(b.by ?? '');
export function merge(me: Me, c: Clean, { truth, pending, running, counting }: Context): Merged {
  const days: Record<string, Days> = { ...me.far, [me.dev]: me.days };
  for (const [id, more] of Object.entries(c.by)) {
    const to: Record<string, Day> = { ...days[id] };
    for (const [k, day] of Object.entries(more)) {
      const old = to[k] ?? EMPTY, replace = truth && id !== me.dev && !pending.days.has(`${id}/${k}`);
      to[k] = replace ? day : Object.fromEntries(FIELDS.map(f => [f, Math.max(old[f], day[f])])) as unknown as Day;
    }
    days[id] = to;
  }
  const { [me.dev]: own = {}, ...far } = days, mine = me.names[me.dev];

  const log = new Map(c.log.map(x => [sessionKey(x), x]));
  for (const x of me.log) {
    const k = sessionKey(x), theirs = log.get(k);
    if (!theirs || !truth || pending.log.has(x.d)) log.set(k, x); else if (x.v && !theirs.v) log.set(k, { ...theirs, v: x.v });   // una base de datos sin la última migración no sabe de chalecos
  }

  const routes = { ...me.routes };
  for (const [id, x] of Object.entries(c.routes)) if (x.at >= (routes[id]?.at ?? -1)) routes[id] = x;

  const set: Partial<Record<Setting, unknown>> = {}, at = { ...me.at }, taken: Setting[] = []; let all = true;
  for (const f of SETTINGS) {
    const v = c[f]; if (v === undefined) continue;
    if (!(c.at[f] > me.at[f] || c.at[f] === me.at[f] && (truth || (v ?? -Infinity) > (me[f] ?? -Infinity)))) continue;
    if (running && isPref(f) && v !== me[f]) { all = false; continue; }   // otro aparato no cambia cómo se comporta la cinta a mitad de sesión
    set[f] = v; at[f] = c.at[f]; taken.push(f);
  }
  const belt = c.belt && c.belt.at > (me.belt?.at ?? 0) && !counting ? c.belt : me.belt;
  return { all, taken, me: { ...me, ...set as Partial<Me>, at, days: own, far, names: { ...me.names, ...c.names, ...mine && { [me.dev]: mine } }, log: [...log.values()].sort(inOrder), routes, belt } };
}
