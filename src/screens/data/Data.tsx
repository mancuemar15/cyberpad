import { useMemo, useState } from 'react';
import { monthOf, sayMonth } from '../../domain/coach.ts';
import { dayKeys, dayOf } from '../../domain/days.ts';
import { date, dec, num, when } from '../../domain/format.ts';
import { GOAL } from '../../domain/goal.ts';
import type { Session } from '../../domain/saved.ts';
import { sessionKey } from '../../domain/saved.ts';
import { legsOf, summit, sumWeek, weekOf } from '../../domain/week.ts';
import { exportSessions } from '../../services/copies.ts';
import { go } from '../../services/nav/state.ts';
import { Button, Empty, Facts, Figure, Fold, Inline, Legend, Page, Profile, Result, Row, Rows, Section, Segmented, Sides, Stack, Text } from '../../ui/index.ts';
import { useCoached, useDays, useNow } from '../hooks.ts';
import type { Metric } from '../session/Week.tsx';
import { TOTAL, WeekChart } from '../session/Week.tsx';

const METRICS = [{ id: 'steps', label: 'Pasos' }, { id: 'minutes', label: 'Minutos' }, { id: 'km', label: 'Km' }, { id: 'up', label: 'Subida' }] as const;
const SAY: Record<Metric, string> = { steps: 'pasos esta semana', minutes: 'esta semana', km: 'km esta semana', up: 'm de subida esta semana' };
const DAYS = 30;

const line = (x: Session) => `${when(x.a ?? x.d)}. ${dec(x.km ?? 0, 1)} km${x.up ? `, ${num(x.up)} m` : ''}`;
function Sessions({ log }: { log: readonly Session[] }) {
  const [shown, show] = useState(20);
  return <Section title={`Sesiones (${num(log.length)})`}>
    <Rows id="sesiones">{log.slice(-shown).reverse().map(x => <Row key={sessionKey(x)} title={x.n ?? 'Sesión'} hint={line(x)} start={<Profile legs={legsOf(x)} mini />} onPress={() => { go('data', { session: x }); }}><b>{dec(x.s / 60, 0)} min</b></Row>)}</Rows>
    {log.length > shown && <Inline><Button kind="quiet" id="ver-mas" onPress={() => { show(shown + 50); }}>Ver más</Button></Inline>}
  </Section>;
}

export function Data() {
  const all = useDays(), me = useCoached(), [metric, setMetric] = useState<Metric>('minutes'), [told, tell] = useState(''), time = new Date(useNow()), week = weekOf(all, time), now = sumWeek(week), before = sumWeek(weekOf(all, time, 1)), month = monthOf({ ...me, ...all }, time);
  const days = useMemo(() => dayKeys(all).map(k => [k, dayOf(all, k)] as const).filter(x => x[1].s >= 30), [all]), up = days.reduce((a, x) => a + x[1].up, 0), { log } = all;
  if (!days.length && !log.length) return <Page title="Datos"><Empty title="Aún no hay nada que contar" action={<Button onPress={() => { go('train'); }}>Ver la sesión de hoy</Button>}>Cuando camines, aquí verás tus pasos, minutos y kilómetros de cada día, y el detalle de cada sesión.</Empty></Page>;
  return <Page title="Datos" action={log.length > 0 && <Button id="exportar" onPress={() => { void exportSessions().then(tell); }}>Exportar</Button>}>
    <Result id="exportado">{told}</Result>
    <Sides main={<Stack>
      <Segmented label="Qué ver" options={METRICS} value={metric} onChange={setMetric} />
      <Figure id="semana" value={TOTAL[metric](now[metric])} label={`${SAY[metric]}. La pasada, ${TOTAL[metric](before[metric])}.`} />
      <Stack gap="s"><WeekChart week={week} metric={metric} />{metric === 'minutes' ? <Legend zones={now.zones} rest={now.rest} /> : metric === 'steps' && <Text soft small>Miles de pasos al día. La línea es tu objetivo, {num(GOAL)}.</Text>}</Stack>
      <Facts wide items={[['pasos', num(now.steps)], ['km', dec(now.km, 1)], ['m de subida', num(now.up)], ['kcal', num(now.kcal)]]} />
    </Stack>} side={<Stack gap="l">
      <Section title="Este mes" hint={sayMonth(month)}><Facts wide id="mes" items={[['días duros', month.hards], ['rutas largas', month.longs], ['días de fuerza', month.strength], ['días de 10.000', month.reached]]} /></Section>
      {up >= 1 && <Section title="Tu subida"><Text>{summit(up)}</Text></Section>}
      {log.length > 0 && <Sessions log={log} />}
      <Fold title="Totales por día" id="por-dia"><Rows>{days.slice(0, DAYS).map(([k, o]) => <Row key={k} title={date(new Date(`${k}T12:00`), { weekday: 'short', day: 'numeric', month: 'short' })} hint={`${o.steps ? `${num(o.steps)} pasos, ` : ''}${dec(o.km, 1)} km${o.k ? `, ${num(o.k)} kcal` : ''}`}>{dec(o.s / 60, 0)} min</Row>)}</Rows></Fold>
    </Stack>} />
  </Page>;
}
