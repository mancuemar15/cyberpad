// Lo que se enseña de un entreno antes de hacerlo. Lo comparten Hoy, Rutas y Trabajar.
import { useEffect, useRef, useState } from 'react';
import { describeLeg } from '../../domain/describe.ts';
import { ZONES, zoneOf } from '../../domain/effort.ts';
import { dec } from '../../domain/format.ts';
import type { Leg, Workout } from '../../domain/workout.ts';
import { byZone, climb, goal, kcalPlan, km, legAt, total, upTo } from '../../domain/workout.ts';
import { isAuto, toggleAuto } from '../../services/workout/session.ts';
import { Button, Detail, Facts, Fold, Inline, Keys, Legend, Pickable, Profile, Row, Rows, Scrubber, Stack, Switch, Text } from '../../ui/index.ts';
import { useMe } from '../hooks.ts';

const NONE = 'Ninguno elegido';
// Qué pieza de una gráfica se ha tocado. Se olvida si la gráfica pasa a enseñar otra cosa.
export function usePicked(what: string) { const [now, set] = useState<{ what: string; i: number | null }>({ what, i: null }); return [now.what === what ? now.i : null, (i: number | null) => { set({ what, i }); }] as const; }
// El entreno de un vistazo. Al tocar una barra dice los ajustes de ese tramo. Solo informa: no cambia nada ni manda nada a la cinta.
export function Chart({ legs, label }: { legs: readonly Leg[]; label: string }) {
  const [i, pick] = usePicked(legs.join('|')), told = i === null ? null : describeLeg(legs, i);
  return <Stack gap="s">
    <Pickable label="Tramos de la sesión" count={legs.length} picked={i} onPick={pick} say={told ? `${told.title}. ${told.text}` : NONE}><Profile legs={legs} label={label} picked={i} /></Pickable>
    <Detail picked={told} hint="Toca una barra para ver sus ajustes." />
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

const FILM = 20;                                           // segundos que dura la vista previa del entreno entero
function Preview({ legs }: { legs: readonly Leg[] }) {
  const [at, setAt] = useState(0), [playing, play] = useState(false), all = total(legs), leg = legAt(legs, at), kg = useMe(me => me.kg), done = upTo(legs, at), from = useRef(0);
  useEffect(() => {
    if (!playing) return;
    let frame = 0, last = 0; const step = (now: number) => { if (last) from.current += Math.min(.1, (now - last) / 1000) * all / FILM; last = now; setAt(Math.min(all, from.current)); if (from.current >= all) play(false); else frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step); return () => { cancelAnimationFrame(frame); };
  }, [playing, all]);
  return <Stack gap="s">
    <Profile legs={legs} at={at} mini={false} />
    <Scrubber id="minuto" label="Minuto de la sesión" value={at} max={all} onChange={x => { play(false); setAt(x); }} />
    <Text><b>{goal(leg)}</b></Text>
    <Text soft small>Minuto {Math.floor(at)} de {dec(all, 0)}. {ZONES[zoneOf(leg[1], leg[2])].name}. Llevas {dec(climb(done), 0)} m de subida{kg ? ` y ${dec(kcalPlan(done, kg), 0)} kcal` : ''}.</Text>
    <Inline><Button icon={playing ? 'stop' : 'play'} onPress={() => { from.current = at >= all ? 0 : at; play(!playing); }}>{playing ? 'Detener' : 'Previsualizar'}</Button></Inline>
  </Stack>;
}

// Por qué es así, tramo a tramo. onReroute: cuando el recorrido es al azar y se puede cambiar.
export function Inside({ work, onReroute }: { work: Workout; onReroute?: () => void }) {
  const n = work.t.length;
  return <Fold title={n === 1 ? 'Ver el tramo' : `Ver los ${n} tramos`} id="por-dentro">
    <Text id="por-que">{work.why}</Text>
    <Preview key={work.n} legs={work.t} />
    <Rows label="Tramos">{work.t.map((x, i) => <Row key={i} title={goal(x)} hint={`${dec(x[0], x[0] % 1 ? 1 : 0)} min`}><Keys items={[[zoneOf(x[1], x[2]), ZONES[zoneOf(x[1], x[2])].name]]} /></Row>)}</Rows>
    {onReroute && <Inline><Button kind="quiet" onPress={onReroute}>Cambiar recorrido</Button></Inline>}
  </Fold>;
}
