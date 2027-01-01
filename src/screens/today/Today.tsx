import { useMemo } from 'react';
import { useStore } from 'zustand';
import { dayOf } from '../../domain/days.ts';
import { dayKey, dec, hours, num } from '../../domain/format.ts';
import { GOAL, sayGoal } from '../../domain/goal.ts';
import { build, LONG, SESSIONS, WEEKS } from '../../domain/plan.ts';
import type { Plan } from '../../domain/progress.ts';
import { outdoors } from '../../domain/progress.ts';
import { sumWeek, weekOf } from '../../domain/week.ts';
import { HARD, level, total, tough } from '../../domain/workout.ts';
import { accounts } from '../../services/account/state.ts';
import { go, nav } from '../../services/nav/state.ts';
import { change } from '../../services/storage/save.ts';
import { begin } from '../../services/workout/session.ts';
import { Button, Facts, Fold, Inline, Meter, Page, Profile, Row, Rows, Section, Sides, Stack, Text, Title } from '../../ui/index.ts';
import { ConnectButton, useStatus } from '../belt/belt.tsx';
import { useDays, useFlash, useMe, useNow } from '../hooks.ts';
import { AutoSwitch, Chart, Forecast, Inside } from '../session/session.tsx';
import { WeekChart } from '../session/Week.tsx';

const place = (i: number) => `Semana ${Math.floor(i / 5) % 4 + 1}, sesión ${i % 5 + 1} de 5`;
const dayAt = (ms: number) => dayKey(new Date(ms));

function PlanList({ current }: { current: number }) {
  const { off, seed, steep, i: next } = useMe(({ off, seed, steep, i }) => ({ off, seed, steep, i }));
  return <Fold title="Elegir otra sesión del plan" id="plan">
    <Text soft>Semana tipo: de lunes a viernes, con la ruta larga el viernes o el fin de semana. No juntes las cuestas y los intervalos.</Text>
    {WEEKS.map((name, w) => <Section key={name} title={name}><Rows>{SESSIONS.map((s, d) => {
      const i = w * 5 + d, { t } = build(i, off, seed, steep);
      return <Row key={s.n} title={s.n} hint={i < next ? 'Hecha' : `${dec(total(t), 0)} min, ${level(t).toLowerCase()}`} current={i === current} onPress={() => { go('train', { view: i }); }}><Profile legs={t} mini /></Row>;
    })}</Rows></Section>)}
  </Fold>;
}

function sayWeek({ walked, minutes, steps, reached }: ReturnType<typeof sumWeek>) {
  if (!walked) return 'Aún no has caminado esta semana.';
  return `${hours(minutes)}${steps ? ` y ${num(steps)} pasos` : ''} en ${walked === 1 ? 'un día' : `${walked} días`}${reached ? `, ${reached === 1 ? 'uno' : reached} con el objetivo cumplido` : ''}.`;
}

// El objetivo es de cada día: va justo debajo de Empezar, para verlo sin buscarlo.
function Steps() {
  const days = useDays(), kg = useMe(me => me.kg), now = dayOf(days, dayAt(useNow()));
  return <Section title="Hoy llevas"><Stack>
    <Meter id="objetivo" label="Pasos de hoy" value={now.steps} max={GOAL} figure={num(now.steps)} unit={`de ${num(GOAL)} pasos`}>{sayGoal(now.steps, days.log)}</Meter>
    <Facts id="hoy" items={[['km', dec(now.km, 2)], ['min', dec(Math.floor(now.s / 60), 0)], ['kcal', kg || now.k ? num(now.k) : '–']]} />
    {!kg && <Text soft small>Pon tu peso en Ajustes para ver las calorías.</Text>}
  </Stack></Section>;
}
function Week() {
  const week = weekOf(useDays(), new Date(useNow()));
  return <Section title="Esta semana" hint={sayWeek(sumWeek(week))}><WeekChart week={week} /></Section>;
}

function Outdoors({ plan }: { plan: Plan }) {               // dos toques: el plan no vuelve atrás
  const [sure, ask] = useFlash();
  return <Inline><Button kind="quiet" id="hecha-fuera" onPress={() => { if (!sure) { ask('sí'); return; } change(outdoors(plan)); go('train'); }}>{sure ? 'Toca otra vez para pasar a la siguiente' : 'La he hecho fuera'}</Button></Inline>;
}

export function Today() {
  const me = useMe(({ i, off, seed, steep, log }) => ({ i, off, seed, steep, log })), { view, custom } = useStore(nav), guest = useStore(accounts, s => !s.account), status = useStatus(), time = useNow();
  const i = view ?? me.i, work = useMemo(() => custom ?? build(i, me.off, me.seed, me.steep), [custom, i, me.off, me.seed, me.steep]), own = !custom && i === me.i;
  const today = me.log.some(x => x.ok && !x.desk && dayAt(x.d) === dayAt(time)), hard = me.log.findLast(x => x.hard), tired = tough(work.t) >= HARD && !!hard && time - hard.d < 40 * 36e5;
  const advice = tired ? 'Tu última sesión dura fue hace menos de dos días. Hoy te conviene más una suave.' : own && today ? 'Hoy ya has entrenado. Esta puede esperar a mañana.' : '';
  return <Page title="Hoy" status={status} action={<ConnectButton />} {...!own && { back: { label: 'Sesión de hoy', onPress: () => { go('train'); } } }}>
    <Sides main={<Stack>
      <Title id="entreno" hint={<span data-testid="cual">{custom ? 'Entreno a medida' : place(i)}. {level(work.t)}.</span>}>{work.n}</Title>
      <Chart legs={work.t} label="Perfil de la sesión" />
      <Forecast legs={work.t} />
      {advice && <Text id="consejo"><b>{advice}</b></Text>}
      <Button kind="main" id="empezar" onPress={() => { begin(work, { i, custom: !!custom }); }}>Empezar</Button>
      {own && i % 5 === LONG && <Outdoors plan={me} />}
      {guest && <Inline><Text soft small id="invitado">Solo se guarda en este aparato.</Text><Button kind="quiet" onPress={() => { go('more'); }}>Entrar</Button></Inline>}
    </Stack>} side={<Steps />} beside={<Week />}
      below={<div><AutoSwitch desk={false} /><Inside work={work} {...!custom && i % 5 === LONG && { onReroute: () => { change({ seed: Math.floor(Math.random() * 1e6) }); } }} /><PlanList current={custom ? -1 : i} /></div>} />
  </Page>;
}
