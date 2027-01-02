import { useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { addMark, adviseLoad, adviseMore, adviseVest, hasMark, offerEase, outdoors, removeMark, sayMore, sayVest, tooSoon, vestOn, weekday, weekState } from '../../domain/coach.ts';
import { dayOf } from '../../domain/days.ts';
import { dayKey, dec, hours, num } from '../../domain/format.ts';
import { GOAL } from '../../domain/goal.ts';
import { LONG, SESSIONS, WALK, WEEKS } from '../../domain/plan.ts';
import { shaped, SHAPES } from '../../domain/shape.ts';
import { comeback, sayDays } from '../../domain/trip.ts';
import { sumWeek, weekOf } from '../../domain/week.ts';
import type { Workout } from '../../domain/workout.ts';
import { HARD, level, total, tough } from '../../domain/workout.ts';
import { accounts } from '../../services/account/state.ts';
import { go, nav } from '../../services/nav/state.ts';
import { change } from '../../services/storage/save.ts';
import { begin, pickShape } from '../../services/workout/session.ts';
import { runs } from '../../services/workout/state.ts';
import { Button, Facts, Fold, Inline, Meter, Page, Profile, Row, Rows, Section, Segmented, Sides, Stack, Text, Title } from '../../ui/index.ts';
import { ConnectButton, useStatus } from '../belt/belt.tsx';
import { useAdvice, useCoached, useDays, useFlash, useGoal, useLoad, useMe, useMore, useNow, useShape, useTrip, useVest, useWorkAdvice } from '../hooks.ts';
import { AutoSwitch, Chart, Forecast, Inside } from '../session/session.tsx';
import type { Fit } from '../session/Start.tsx';
import { Note, Start, VestPicker } from '../session/Start.tsx';
import { WeekChart } from '../session/Week.tsx';
import { TripBox } from './Trip.tsx';

const dayAt = (ms: number) => dayKey(new Date(ms)), block = (i: number) => Math.floor(i / 5) % WEEKS.length;

function PlanList({ current }: { current: number }) {
  const { plan } = useAdvice(), me = useCoached(), { done } = weekState(me, new Date(useNow()));
  return <Fold title="Elegir otra sesión del plan" id="plan">
    <Text soft>Puedes hacer la que quieras. Solo evita dos días duros seguidos.</Text>
    {WEEKS.map((name, w) => <Section key={name} title={name}><Rows>{SESSIONS.map((s, d) => {
      const i = w * 5 + d, { t } = shaped(i, plan, 'down');
      return <Row key={s.n} title={s.n} hint={w === block(plan.i) && done.has(d) ? 'Hecha esta semana' : `${dec(total(t), 0)} min, ${level(t).toLowerCase()}`} current={i === current} onPress={() => { go('train', { view: i }); }}><Profile legs={t} mini /></Row>;
    })}</Rows></Section>)}
  </Fold>;
}

function sayWeek({ walked, minutes, reached }: ReturnType<typeof sumWeek>) {
  if (!walked) return 'Aún no has caminado esta semana.';
  return reached ? `Objetivo cumplido ${reached} de ${walked} ${walked === 1 ? 'día' : 'días'}. ${hours(minutes)}.` : `${hours(minutes)} en ${walked === 1 ? 'un día' : `${walked} días`}.`;
}

// El objetivo es de cada día: va justo debajo de Empezar, para verlo sin buscarlo. Y debajo, cuánto caminar trabajando para llegar.
function Steps() {
  const days = useDays(), kg = useMe(me => me.kg), now = dayOf(days, dayAt(useNow())), goal = useGoal(), work = useWorkAdvice();
  return <Section title="Hoy llevas"><Stack>
    <Meter id="objetivo" label="Pasos de hoy" value={now.steps} max={GOAL} figure={num(now.steps)} unit={`de ${num(GOAL)} pasos`}>{goal}</Meter>
    {!!work?.min && <Rows><Row id="consejo-trabajo" title={`Trabajando, ${work.title}`} hint={work.why} onPress={() => { change({ min: work.min, h: work.h }); go('desk'); }} /></Rows>}
    <Facts id="hoy" items={[['km', dec(now.km, 2)], ['min', dec(Math.floor(now.s / 60), 0)], ['kcal', kg || now.k ? num(now.k) : '–']]} />
    {!kg && <Text soft small>Pon tu peso en Ajustes para ver las calorías.</Text>}
  </Stack></Section>;
}
function Week() {
  const week = weekOf(useDays(), new Date(useNow()));
  return <Section title="Esta semana" hint={sayWeek(sumWeek(week))}><WeekChart week={week} /></Section>;
}

function Outdoors() {                                      // dos toques: la semana no vuelve atrás
  const [sure, ask] = useFlash(), me = useCoached(), now = useNow();
  return <Inline><Button kind="quiet" id="hecha-fuera" onPress={() => { if (!sure) { ask('sí'); return; } change(outdoors(me, new Date(now))); go('train'); }}>{sure ? 'Toca otra vez para apuntarla' : 'He hecho la ruta larga fuera'}</Button></Inline>;
}

// Los días sin cinta también tienen su recomendación.
const OFF = { strength: 'Fuerza en casa', rest: 'Descanso', done: 'Hecho por hoy' } as const;
function Off({ kind, why }: { kind: keyof typeof OFF; why: string }) {
  const marks = useMe(me => me.marks), now = new Date(useNow()), vest = vestOn(marks, now);
  return <>
    <Title id="entreno" hint={<span data-testid="cual">{why}</span>}>{OFF[kind]}</Title>
    {kind === 'strength' && <Strength marks={marks} now={now} />}
    {hasMark(marks, 'F', now) && <Inline><Text soft small>Fuerza apuntada{vest ? `, con ${vest} kg de chaleco` : ''}.</Text><Button kind="quiet" id="quitar-fuerza" onPress={() => { change({ marks: removeMark(marks, 'F', now) }); }}>Quitar</Button></Inline>}
  </>;
}
function Strength({ marks, now }: { marks: string; now: Date }) {
  const tip = adviseVest(marks), [chosen, choose] = useState<number | null>(null), kg = chosen ?? tip.kg;
  return <>
    <Text>Piernas, empuje, tirón y abdomen. De 20 a 30 minutos.</Text>
    <Section title="Chaleco, en kg"><Stack gap="s"><VestPicker value={kg} onChange={choose} /><Note>{tip.why}</Note></Stack></Section>
    <Button kind="main" id="fuerza-hecha" onPress={() => { change({ marks: addMark(marks, 'F', now, kg) }); }}>Ya la he hecho</Button>
  </>;
}
// La sesión con lo que se haya ajustado: el tiempo ya viene en work; aquí, el chaleco y la cuesta. Una pegada se queda como está.
function useFitted(work: Workout, i: number | null, base: number): { work: Workout; fit: Fit | null } {
  const me = useCoached(), kg = useMe(x => x.kg), vest = useVest(), answer = useStore(runs, s => s.eased), more = useMore(), now = useNow(), { plan } = useAdvice();
  return useMemo(() => {
    if (i === null) return { work, fit: null };
    const date = new Date(now), tip = adviseLoad(me, plan, i, date), offer = offerEase(work.t, kg, vest, tip.kg), eased = !!offer && (answer ?? offer.advised), time = adviseMore(me, date);
    return { work: eased ? { ...work, t: offer.t } : work, fit: { time: { tip: time, base, told: sayMore(time, more, i) }, vest: { tip, offer, eased, told: sayVest(tip, kg, vest, offer, eased) } } };
  }, [work, i, base, more, me, plan, kg, vest, answer, now]);
}
function Session({ fitted: { work, fit }, i, hint }: { fitted: ReturnType<typeof useFitted>; i: number | null; hint: string }) {   // i vacío: entreno a medida
  const me = useCoached(), now = new Date(useNow()), vest = useVest(), shape = useShape(), trip = useTrip(), load = useLoad(vest), { again, plan } = useAdvice(), soon = tough(work.t, load) >= HARD && tooSoon(me, now);
  const away = comeback(me.log, me.marks, now), note = away ? sayDays(away, !!trip && !trip.over) : soon ? 'Tu último día duro fue hace menos de dos días. Hoy te conviene más algo suave.' : again && hint ? `Repites la semana ${block(plan.i) + 1}: la última fue corta.` : '';
  return <>
    <Title id="entreno" hint={<span data-testid="cual">{hint || `${i === null ? 'Entreno a medida' : WEEKS[block(i)] ?? ''}. ${level(work.t, load)}.`}</span>}>{work.n}</Title>
    <Stack gap="s">{i !== null && i % 5 !== WALK && <Segmented label="Forma de la sesión" options={SHAPES.map(({ id, n }) => ({ id, label: n }))} value={shape} onChange={pickShape} />}<Chart legs={work.t} label="Perfil de la sesión" vest={vest} /></Stack>
    <Forecast legs={work.t} vest={vest} />
    {note && <Text id="consejo"><b>{note}</b></Text>}
    <Start fit={fit} onPress={() => { begin(work, { ...i !== null && { i }, custom: i === null }); }} />
  </>;
}

export function Today() {
  const { view, custom } = useStore(nav), guest = useStore(accounts, s => !s.account), status = useStatus(), me = useCoached(), now = new Date(useNow()), { kind, d, why, plan } = useAdvice();
  const own = view === null && !custom, off = own && kind !== 'go', i = view ?? block(plan.i) * 5 + d, more = useMore(), shape = useShape(), work = useMemo(() => custom ?? shaped(i, plan, shape, more), [custom, i, plan, shape, more]), base = useMemo(() => Math.round(total(shaped(i, plan, 'down').t)), [i, plan]);
  const fitted = useFitted(work, custom ? null : i, base), vest = useVest(), longLeft = own && !weekState(me, now).done.has(LONG) && (kind === 'go' ? d === LONG : kind === 'rest' && weekday(now) >= 4);
  return <Page title="Hoy" status={status} action={<ConnectButton />} {...!own && { back: { label: 'Lo de hoy', onPress: () => { go('train'); } } }}>
    <Sides main={<Stack>
      {off ? <Off kind={kind} why={why} /> : <Session fitted={fitted} i={custom ? null : i} hint={own ? why : ''} />}
      {longLeft && <Outdoors />}
    </Stack>} side={<Steps />} beside={<Week />}
      below={<Stack gap="l"><TripBox /><div>{guest && <Inline><Text soft small id="invitado">Solo se guarda en este aparato.</Text><Button kind="quiet" onPress={() => { go('more'); }}>Entrar</Button></Inline>}{!off && <><AutoSwitch desk={false} /><Inside work={fitted.work} vest={vest} {...!custom && { note: SHAPES.find(x => x.id === shape)?.why ?? '' }} {...!custom && i % 5 === LONG && shape === 'mix' && { onReroute: () => { change({ seed: Math.floor(Math.random() * 1e6) }); } }} /></>}<PlanList current={custom || off ? -1 : i} /></div></Stack>} />
  </Page>;
}
