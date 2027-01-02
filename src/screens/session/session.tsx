// Lo que se enseña de un entreno antes de hacerlo. Lo comparten Hoy, Rutas y Trabajar.
import { useState } from 'react';
import { describeLeg, hardest } from '../../domain/describe.ts';
import { ZONES, zoneOf } from '../../domain/effort.ts';
import { dec } from '../../domain/format.ts';
import type { Leg, Workout } from '../../domain/workout.ts';
import { byZone, climb, goal, kcalPlan, km, total } from '../../domain/workout.ts';
import { isAuto, toggleAuto } from '../../services/workout/session.ts';
import { Button, Detail, Facts, Fold, Inline, Keys, Legend, Pickable, Profile, Row, Rows, Stack, Switch, Text } from '../../ui/index.ts';
import { useLoad, useMe } from '../hooks.ts';

const NONE = 'Ninguno elegido';
// Qué pieza de una gráfica se ha tocado. Se olvida si la gráfica pasa a enseñar otra cosa.
export function usePicked(what: string) { const [now, set] = useState<{ what: string; i: number | null }>({ what, i: null }); return [now.what === what ? now.i : null, (i: number | null) => { set({ what, i }); }] as const; }
// Chart, Forecast e Inside admiten vest, los kilos del chaleco, porque cambian el esfuerzo y las calorías.
// El entreno de un vistazo. Al tocar una barra dice los ajustes de ese tramo. Solo informa: no cambia nada ni manda nada a la cinta.
export function Chart({ legs, label, vest }: { legs: readonly Leg[]; label: string; vest?: number | undefined }) {
  const [i, pick] = usePicked(legs.join('|')), load = useLoad(vest), told = i === null ? null : describeLeg(legs, i, load);
  return <Stack gap="s">
    <Pickable label="Tramos de la sesión" count={legs.length} picked={i} onPick={pick} say={told ? `${told.title}. ${told.text}` : NONE}><Profile legs={legs} label={label} picked={i} load={load} /></Pickable>
    <Detail told={told} hint={hardest(legs)} name="Tramo" picked={i} count={legs.length} onPick={pick}><Legend zones={byZone(legs, load)} /></Detail>
  </Stack>;
}

export function Forecast({ legs, vest }: { legs: readonly Leg[]; vest?: number }) {
  const kg = useMe(me => me.kg);
  return <Facts id="previsto" items={[['min', dec(total(legs), 0)], ['km', dec(km(legs), 1)], ['m subida', dec(climb(legs), 0)], ['kcal', kg ? dec(kcalPlan(legs, kg, vest), 0) : '–']]} />;
}

export function AutoSwitch({ desk }: { desk: boolean }) {
  const on = useMe(() => isAuto(desk));
  return <Switch id="automatico" label="Cambios automáticos" hint={on ? 'Cambia sola y te avisa 10 s antes.' : 'Te avisa 10 s antes y cambias tú.'} on={on} onChange={() => { toggleAuto(desk); }} />;
}

// Por qué es así, tramo a tramo. onReroute: cuando el recorrido es al azar y se puede cambiar.
export function Inside({ work, vest, note, onReroute }: { work: Workout; vest?: number; note?: string; onReroute?: () => void }) {   // note: cómo es la forma elegida
  const load = useLoad(vest), keys = (x: Leg) => { const z = zoneOf(x[1], x[2], load); return [[z, ZONES[z].name]] as const; };
  return <Fold title="Cómo es esta sesión" id="por-dentro">
    <Text id="por-que">{note ? `${note} ` : ''}{work.why}</Text>
    <Rows label="Tramos">{work.t.map((x, i) => <Row key={i} title={goal(x)} hint={`${dec(x[0], x[0] % 1 ? 1 : 0)} min`}><Keys items={keys(x)} /></Row>)}</Rows>
    {onReroute && <Inline><Button kind="quiet" onPress={onReroute}>Otro recorrido</Button></Inline>}
  </Fold>;
}
