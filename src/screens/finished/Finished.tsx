import { clock, dec, num } from '../../domain/format.ts';
import { sayResult } from '../../domain/coach.ts';
import { sayAnswer } from '../../domain/progress.ts';
import { comeback } from '../../domain/trip.ts';
import { legsOf } from '../../domain/week.ts';
import { total } from '../../domain/workout.ts';
import { discard, save } from '../../services/workout/session.ts';
import type { Run } from '../../services/workout/state.ts';
import { Button, Equal, Facts, Inline, Meter, Page, Section, Stack, Text, Title } from '../../ui/index.ts';
import { useBelt, useCoached, useMe, useNow, useTrip } from '../hooks.ts';
import { Chart } from '../session/session.tsx';

export function Finished({ run }: { run: Run }) {
  const moving = useBelt(s => s.linked && (s.live.kmh ?? 0) > 0), me = useCoached(), now = useNow(), kg = useMe(me => me.kg), trip = useTrip(run), away = comeback(me.log, me.marks, new Date(now)), walked = (trip?.trip.unit === 'm' ? run.up : run.km) * (away ? 2 : 1), passed = trip?.passed(trip.done - walked), legs = legsOf({ s: run.sec, p: run.p }), whole = run.sec >= total(run.work.t) * 54;
  const extras = [run.vest && `${run.vest} kg de chaleco`, run.taken && (run.taken === 'wall' ? 'un muro de propina' : 'un esprint de propina')].filter(Boolean).join(' y ');
  const facts: [string, string][] = [['duración', clock(Math.round(run.sec))], ['km', dec(run.km, 2)], ['pasos', run.counts ? num(run.steps) : '–'], ['m de subida', num(run.up)]]; if (kg) facts.push(['kcal', num(run.kcal)]);
  return <Page title="Terminado"><Stack>
    <Title hint={`${whole ? 'Sesión completa' : 'Sesión acortada'}${extras ? `, con ${extras}` : ''}. ${sayResult(me, run, new Date(now))}`}>{run.work.n}</Title>
    {legs.length > 0 && <Chart legs={legs} label="Ritmo real" vest={run.vest} />}
    <Facts wide id="resultado" items={facts} />
    {trip && <Section title="Tu viaje" hint={`${away ? 'Hoy cuenta doble. ' : ''}${passed ? `Has pasado ${passed}. ` : ''}${trip.text}`}><Meter id="viaje" label="Tu viaje" value={trip.done} max={trip.trip.total} figure={trip.figure} unit={trip.unit} /></Section>}
    {moving && <Text><b>La cinta sigue en marcha: para cuando quieras.</b></Text>}
    <div data-testid="valorar">{run.work.desk ? <Button kind="main" id="valorar-0" onPress={() => { save(0); }}>Guardar</Button>
      : <Section title="¿Cómo ha ido?" hint={sayAnswer(run)}><Equal><Button id="valorar-1" onPress={() => { save(1); }}>Fácil</Button><Button id="valorar-0" onPress={() => { save(0); }}>En su punto</Button><Button id="valorar--1" onPress={() => { save(-1); }}>Muy duro</Button></Equal></Section>}</div>
    <Inline><Button kind="quiet" id="descartar" onPress={discard}>No guardar esta sesión</Button></Inline>
  </Stack></Page>;
}
