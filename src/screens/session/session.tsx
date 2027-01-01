// Lo que se enseña de un entreno antes de hacerlo. Lo comparten Hoy, Rutas y Trabajar.
import { useState } from 'react';
import { describeLeg } from '../../domain/describe.ts';
import { ZONES, zoneOf } from '../../domain/effort.ts';
import { dec } from '../../domain/format.ts';
import type { Leg, Workout } from '../../domain/workout.ts';
import { byZone, climb, goal, kcalPlan, km, total } from '../../domain/workout.ts';
import { isAuto, toggleAuto } from '../../services/workout/session.ts';
import { Button, Detail, Facts, Fold, Inline, Keys, Legend, Pickable, Profile, Row, Rows, Stack, Switch, Text } from '../../ui/index.ts';
import { useMe } from '../hooks.ts';

const NONE = 'Ninguno elegido';
// Qué pieza de una gráfica se ha tocado. Se olvida si la gráfica pasa a enseñar otra cosa.
export function usePicked(what: string) { const [now, set] = useState<{ what: string; i: number | null }>({ what, i: null }); return [now.what === what ? now.i : null, (i: number | null) => { set({ what, i }); }] as const; }
// El entreno de un vistazo. Al tocar una barra dice los ajustes de ese tramo. Solo informa: no cambia nada ni manda nada a la cinta.
export function Chart({ legs, label }: { legs: readonly Leg[]; label: string }) {
  const [i, pick] = usePicked(legs.join('|')), told = i === null ? null : describeLeg(legs, i);
  return <Stack gap="s">
    <Pickable label="Tramos de la sesión" count={legs.length} picked={i} onPick={pick} say={told ? `${told.title}. ${told.text}` : NONE}><Profile legs={legs} label={label} picked={i} /></Pickable>
    <Detail told={told} hint="Toca una barra para ver sus ajustes." name="Tramo" picked={i} count={legs.length} onPick={pick} />
    <Legend zones={byZone(legs)} />
  </Stack>;
}

export function Forecast({ legs }: { legs: readonly Leg[] }) {
  const kg = useMe(me => me.kg);
  return <Facts id="previsto" items={[['min', dec(total(legs), 0)], ['km', dec(km(legs), 1)], ['m subida', dec(climb(legs), 0)], ['kcal', kg ? dec(kcalPlan(legs, kg), 0) : '–']]} />;
}

export function AutoSwitch({ desk }: { desk: boolean }) {
  const on = useMe(() => isAuto(desk));
  return <Switch id="automatico" label="Cambios automáticos" hint={on ? 'La cinta cambia sola. Siempre avisa antes.' : 'Los cambios los haces tú. También avisa antes.'} on={on} onChange={() => { toggleAuto(desk); }} />;
}

// Por qué es así, tramo a tramo. onReroute: cuando el recorrido es al azar y se puede cambiar.
export function Inside({ work, onReroute }: { work: Workout; onReroute?: () => void }) {
  const n = work.t.length;
  return <Fold title={n === 1 ? 'Ver el tramo' : `Ver los ${n} tramos`} id="por-dentro">
    <Text id="por-que">{work.why}</Text>
    <Rows label="Tramos">{work.t.map((x, i) => <Row key={i} title={goal(x)} hint={`${dec(x[0], x[0] % 1 ? 1 : 0)} min`}><Keys items={[[zoneOf(x[1], x[2]), ZONES[zoneOf(x[1], x[2])].name]]} /></Row>)}</Rows>
    {onReroute && <Inline><Button kind="quiet" onPress={onReroute}>Cambiar recorrido</Button></Inline>}
  </Fold>;
}
