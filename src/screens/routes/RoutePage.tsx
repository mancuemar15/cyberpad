import { useMemo, useState } from 'react';
import { dec, num } from '../../domain/format.ts';
import type { Climb } from '../../domain/describe.ts';
import { describeSlope } from '../../domain/describe.ts';
import { hasDown, inclines } from '../../domain/gpx.ts';
import type { Silhouette } from '../../domain/ridge.ts';
import { silhouetteOf } from '../../domain/ridge.ts';
import { buildRoute, chain, EFFORT, findStage, FIRM, PACES, sayStages } from '../../domain/routes.ts';
import { level } from '../../domain/workout.ts';
import { go } from '../../services/nav/state.ts';
import { removeRoute, toggleDowns } from '../../services/routes.ts';
import { change } from '../../services/storage/save.ts';
import { begin } from '../../services/workout/session.ts';
import { Button, Detail, Inline, Keys, Page, Pickable, Ridge, Section, Segmented, Sides, Stack, Stepper, Switch, Text, Title, Track } from '../../ui/index.ts';
import { ConnectButton, useStatus } from '../belt/belt.tsx';
import { useFlash, useLoad, useMe, useOwnGroups, useVest } from '../hooks.ts';
import { AutoSwitch, Chart, Forecast, Inside, usePicked } from '../session/session.tsx';
import { Start } from '../session/Start.tsx';

const SPEEDS = PACES.map((x, id) => ({ id, label: x.n })), STEEP = [['easy', 'hasta 2 %'], ['mid', '3 a 8 %'], ['hard', 'más de 8 %']] as const;
const HARDER: Record<number, string> = { [-2]: 'Más suave', [-1]: 'Un poco más suave', 0: 'Normal', 1: 'Un poco más duro', 2: 'Más duro', 3: 'Bastante más duro', 4: 'Mucho más duro' };   // de medio en medio MET

// El perfil de la ruta. Al tocar una rampa dice cuánto sube y a qué velocidad la harás.
function Slopes({ route, from, to, climb }: { route: Silhouette; from: number; to: number; climb: Climb }) {
  const [i, pick] = usePicked(route.k.join('|')), told = i === null ? null : describeSlope(route, i, climb), top = describeSlope(route, route.k.reduce((a, x, j) => x[1] > (route.k[a]?.[1] ?? 0) ? j : a, 0), climb);
  return <Stack gap="s">
    <Pickable label="Rampas de la ruta" count={route.k.length} picked={i} onPick={pick} say={told ? `${told.title}. ${told.text}` : 'Ninguna elegida'}><Ridge route={route} from={from} to={to} picked={i} label="Perfil de altitud de la ruta entera, con esta etapa resaltada" large /></Pickable>
    <Detail tall told={told} hint={top ? `La rampa más dura: ${top.title.replace(' %', '\u00a0%')}` : ''} name="Rampa" picked={i} count={route.k.length} onPick={pick} /><Keys items={STEEP} />
  </Stack>;
}

const first = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
function Remove({ id }: { id: string }) {                  // dos toques, como arrancar
  const [sure, ask] = useFlash();
  return <Button kind="quiet" id="quitar-ruta" onPress={() => { if (!sure) { ask('sí'); return; } removeRoute(id); go('route'); }}>{sure ? 'Toca otra vez para quitarla' : 'Quitar esta ruta'}</Button>;
}

export function RoutePage() {
  const own = useOwnGroups(), me = useMe(({ r, pace, off, steep, eff, routes }) => ({ r, pace, hard: steep ?? off, eff, routes })), status = useStatus(), vest = useVest(), load = useLoad(vest), [low] = useState(0), [run, join] = useState({ from: '', count: 1 });
  const { group, stage, index } = useMemo(() => findStage(me.r, own), [me.r, own]), count = run.from === stage.id ? run.count : 1, stages = chain(group, index, count), last = stages.at(-1) ?? stage, chained = stages.length > 1, name = sayStages(index, stages.length);   // al cambiar de etapa se vuelve a una
  const work = useMemo(() => buildRoute(stage.id, me.pace, me.hard, own, me.eff, count), [stage.id, me.pace, me.hard, own, me.eff, count]);
  const file = stage.own ? me.routes[stage.own]?.v : null, real = !!stage.k, route = useMemo(() => file ?? silhouetteOf(group.stages.flatMap(s => s.k ?? [])), [file, group]), many = group.stages.length > 1;
  const before = group.stages.slice(0, index).flatMap(s => s.k ?? []).reduce((a, x) => a + x[0], low), from = stage.from ?? before, to = last.to ?? before + stages.flatMap(s => s.k ?? []).reduce((a, x) => a + x[0], 0);
  const main = <Stack>
    <Title id="ruta" hint={real ? `${dec(route.km, 1)} km y ${num(route.up)} m de subida. ${group.about}.` : stage.why}>{real ? group.name : stage.title}</Title>
    {file && <Track path={file.xy} from={from / route.km} to={to / route.km} label="Recorrido de la ruta, con esta etapa resaltada" />}
    {real ? <Slopes route={route} from={from} to={to} climb={{ inclines: file ? inclines(file) : inclines(route), pace: me.pace, extra: me.eff, skip: !!file?.skip, exact: !!file }} /> : <Chart legs={work.t} label="Perfil del reto" vest={vest} />}
    {real && many && <Segmented label="Etapa" options={group.stages.map((s, i) => ({ id: s.id, label: String(i + 1) }))} value={stage.id} onChange={r => { change({ r }); }} />}
    {real && many && <div data-testid="seguidas"><Stepper size="s" label="etapas seguidas" value={chained ? first(name) : 'Solo esta etapa'} onStep={by => { join({ from: stage.id, count: count + by }); }} canDown={chained} canUp={index + count < group.stages.length} /></div>}
  </Stack>;
  const side = <Stack>
    {real && <Section title={chained ? first(name) : many ? `${first(name)}. ${stage.title}` : stage.title} id="etapa" hint={`${level(work.t, load)}. ${work.why}`} />}
    <Forecast legs={work.t} vest={vest} />
    {real && <Section><Segmented label="Ritmo" options={SPEEDS} value={me.pace} onChange={pace => { change({ pace }); }} /><Text soft small id="ritmo">{(PACES[me.pace] ?? FIRM).talk}</Text></Section>}
    {real && <Section title="Esfuerzo"><Stepper size="s" label="esfuerzo" value={HARDER[me.eff] ?? ''} onStep={by => { change({ eff: me.eff + by }); }} canDown={me.eff > EFFORT[0]} canUp={me.eff < EFFORT[1]} /></Section>}
    <Start {...real && many && { label: `Empezar ${chained ? 'las' : 'la'} ${name}` }} onPress={() => { begin(work); }} />
    <div><AutoSwitch desk={false} />{file && hasDown(file) && <Switch id="bajadas" label="Hacer las bajadas" hint="Van en llano, porque la cinta no baja." on={!file.skip} onChange={() => { toggleDowns(stage); }} />}<Inside work={work} vest={vest} /></div>
    {stage.own && <Inline><Remove id={stage.own} /></Inline>}
  </Stack>;
  return <Page title={group.name} status={status} back={{ label: 'Rutas', onPress: () => { go('route'); } }} action={<ConnectButton />}><Sides main={main} side={side} /></Page>;
}
