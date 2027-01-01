import { useMemo, useState } from 'react';
import { dec, num } from '../../domain/format.ts';
import type { Silhouette } from '../../domain/ridge.ts';
import { silhouetteOf } from '../../domain/ridge.ts';
import type { Group, Stage } from '../../domain/routes.ts';
import { buildRoute, ROUTES } from '../../domain/routes.ts';
import { level, total } from '../../domain/workout.ts';
import { go } from '../../services/nav/state.ts';
import { addRoute } from '../../services/routes.ts';
import { change } from '../../services/storage/save.ts';
import { FileButton, Fold, Page, Profile, Result, Row, Rows, Section, Stack, Text } from '../../ui/index.ts';
import { useMe, useOwnGroups } from '../hooks.ts';
import { RouteCard } from './RouteCard.tsx';
import styles from './Routes.module.css';

const climbs = ROUTES.filter(g => g.stages.every(s => s.k)), dares = ROUTES.filter(g => !g.stages.every(s => s.k));
// El perfil de una ruta: el de su archivo o, si no lo hay, el que sale de sus pendientes.
export function useSilhouettes(groups: readonly Group[]): Map<string, Silhouette> { const routes = useMe(me => me.routes); return useMemo(() => new Map(groups.map(g => [g.id, routes[g.id]?.v ?? silhouetteOf(g.stages.flatMap(s => s.k ?? []))])), [groups, routes]); }
const open = (s: Stage | undefined) => { if (s) { change({ r: s.id }); go('route', { routeOpen: true }); } };

export function Routes() {
  const own = useOwnGroups(), groups = useMemo(() => [...own, ...climbs], [own]), shapes = useSilhouettes(groups), { log, pace, off, eff } = useMe(({ log, pace, off, eff }) => ({ log, pace, off, eff })), [told, tell] = useState('');
  const done = useMemo(() => new Set(log.filter(x => x.ok).map(x => x.id)), [log]);
  return <Page title="Rutas" action={<FileButton icon="more" onFile={f => { tell('Leyendo…'); void addRoute(f).then(tell); }}>Añadir GPX</FileButton>}>
    <Stack gap="l">
      <div><Result id="gpx">{told}</Result><Text soft>Subidas reales por etapas. Una dura por semana, como máximo.</Text></div>
      <div className={styles.grid} data-testid="rutas">{groups.map(g => {
        const r = shapes.get(g.id), hechas = g.stages.map(s => done.has(s.id));
        return r && <RouteCard key={g.id} name={g.name} about={`${dec(r.km, 1)} km, ${num(r.up)} m de subida${g.stages.length > 1 ? `, ${g.stages.length} etapas` : ''}`} route={r} done={hechas} onPress={() => { open(g.stages[Math.max(0, hechas.indexOf(false))]); }} />;
      })}</div>
      {dares.map(g => <Section key={g.id} title={g.name} hint={g.about}><Rows>{g.stages.map(s => { const { t } = buildRoute(s.id, pace, off, [], eff); return <Row key={s.id} title={s.title} hint={`${done.has(s.id) ? 'Hecho. ' : ''}${dec(total(t), 0)} min, ${level(t).toLowerCase()}`} onPress={() => { open(s); }}><Profile legs={t} mini /></Row>; })}</Rows></Section>)}
      <Fold title="De dónde sacar una ruta"><Text soft>En la web de Wikiloc, abre la ruta que te guste, pulsa Descargar y elige el formato GPX. También valen las de Strava, Garmin o Komoot. Aquí se convierte en etapas con su desnivel real.</Text></Fold>
    </Stack>
  </Page>;
}
