import { useMemo } from 'react';
import { dec } from '../../domain/format.ts';
import { buildDesk, DESK, GRADES, MINUTES, shapeOf, SHAPES } from '../../domain/desk.ts';
import { change } from '../../services/storage/save.ts';
import { begin } from '../../services/workout/session.ts';
import { Button, Inline, Page, Section, Segmented, Sides, Stack, Switch, Text } from '../../ui/index.ts';
import { ConnectButton, useStatus } from '../belt/belt.tsx';
import { useGoal, useMe, useVest, useWorkAdvice } from '../hooks.ts';
import { AutoSwitch, Chart, Forecast, Inside } from '../session/session.tsx';
import { Start } from '../session/Start.tsx';

const TASKS = DESK.map((x, id) => ({ id, label: x.s })), SLOPES = GRADES.map((x, id) => ({ id, label: x.top ? `${x.top} %` : x.n })), TIMES = MINUTES.map(id => ({ id, label: String(id) }));
export function Work() {
  const { d, min, h, mix, bip } = useMe(({ d, min, h, mix, bip }) => ({ d, min, h, mix, bip })), status = useStatus(), work = useMemo(() => buildDesk(d, min, h, shapeOf(mix)), [d, min, h, mix]);
  const vest = useVest(), goal = useGoal(), advice = useWorkAdvice(), used = advice?.min === min && advice.h === h;
  return <Page title="Trabajar" status={status} action={<ConnectButton />}>
    <Sides main={<Stack>
      <Segmented label="Qué vas a hacer" options={TASKS} value={d} onChange={x => { change({ d: x }); }} />
      <Text soft id="cual">{dec(DESK[d]?.k ?? 0, 1)} km/h{work.about}</Text>
      <Chart legs={work.t} label="Perfil de la sesión" vest={vest} />
      <Forecast legs={work.t} vest={vest} />
      {advice && <Inline><Text soft small id="consejo-trabajo">{used || !advice.min ? `${advice.min ? 'Es lo que te conviene hoy' : advice.title}. ${advice.why}` : `Hoy te conviene: ${advice.title}.`}</Text>{!used && advice.min > 0 && <Button kind="quiet" id="usar-consejo" onPress={() => { change({ min: advice.min, h: advice.h }); }}>Ponerlo</Button>}</Inline>}
      <Start onPress={() => { begin(work); }} />
      {!!work.grade && <Inline><Button kind="quiet" onPress={() => { change({ mix: (mix + 1) % SHAPES.length }); }}>Otro recorrido</Button></Inline>}
    </Stack>} side={<Stack gap="l">
      <Section title="Cuánto sube"><Segmented label="Cuesta máxima" options={SLOPES} value={h} onChange={x => { change({ h: x }); }} /></Section>
      <Section title="Cuántos minutos"><Segmented label="Minutos" options={TIMES} value={min} onChange={x => { change({ min: x }); }} /><Text soft small id="pasos-que-faltan">{goal}</Text></Section>
      <div><AutoSwitch desk /><Switch label="Pitido antes de cada cambio" hint="Sin voz, por si estás en una llamada. El aviso en pantalla sale siempre." on={bip} onChange={x => { change({ bip: x }); }} /><Inside work={work} vest={vest} /></div>
    </Stack>} />
  </Page>;
}
