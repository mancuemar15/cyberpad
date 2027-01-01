import { FEEL, mean } from '../../domain/csv.ts';
import { ZONES, zoneOf } from '../../domain/effort.ts';
import { clock, dec, num, when } from '../../domain/format.ts';
import type { Session } from '../../domain/saved.ts';
import type { Pace } from '../../domain/week.ts';
import { legsOf } from '../../domain/week.ts';
import { goal } from '../../domain/workout.ts';
import { go } from '../../services/nav/state.ts';
import { Facts, Keys, Page, Row, Rows, Section, Sides, Stack, Text, Title } from '../../ui/index.ts';
import { useLoad, useMe } from '../hooks.ts';
import { Chart } from '../session/session.tsx';

// Las sesiones antiguas traen menos datos: lo que falta no se enseña.
export function SessionPage({ session: x }: { session: Session }) {
  const names = useMe(me => me.names), load = useLoad(x.v), zone = (q: Pace) => { const z = zoneOf(q[1], q[2], load); return [[z, ZONES[z].name]] as const; }, legs = legsOf(x), from = x.by && names[x.by], facts: [string, string][] = [['duración', clock(Math.round(x.s))], ['km', dec(x.km ?? 0, 2)], ['km/h de media', dec(mean(x), 1)]];
  if (x.up !== undefined) facts.push(['m de subida', num(x.up)]); if (x.steps) facts.push(['pasos', num(x.steps)]); if (x.k) facts.push(['kcal', num(x.k)]);
  const notes = [x.v && `Con ${x.v} kg de chaleco.`, !x.desk && x.r !== undefined && `Te pareció: ${FEEL[x.r].toLowerCase()}.`, x.ok === false && 'Hiciste menos de la mitad.', x.m !== undefined && (x.m ? 'Datos medidos por la cinta.' : 'Datos previstos, sin cinta conectada.'), from && `Desde: ${from}.`, `Guardada ${when(x.d)}.`].filter(Boolean).join(' ');
  return <Page title="Sesión" back={{ label: 'Datos', onPress: () => { go('data'); } }}>
    <div data-testid="sesion"><Sides main={<Stack><Title hint={when(x.a ?? x.d)}>{x.n ?? 'Sesión'}</Title>{legs.length > 0 && <Chart legs={legs} label="Ritmo real" vest={x.v} />}<Facts wide items={facts} /><Text soft>{notes}</Text></Stack>}
      side={x.p && x.p.length > 0 && <Section title="Ritmo y cuesta"><Rows>{x.p.map((q, i) => <Row key={i} title={goal(q)} hint={`Desde ${clock(q[0])}`}><Keys items={zone(q)} /></Row>)}</Rows></Section>} /></div>
  </Page>;
}
