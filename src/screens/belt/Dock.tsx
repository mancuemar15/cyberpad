// Lo que está siempre a mano fuera del entreno: avisos, Parar si hay cinta y las pestañas. Va por encima de la página, así que al aparecer
// no mueve nada; solo le dice cuánto sitio ocupa.
import { useLayoutEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { connect, retry } from '../../services/belt/connection.ts';
import { halt } from '../../services/belt/control.ts';
import type { Page } from '../../services/nav/state.ts';
import { go, nav } from '../../services/nav/state.ts';
import { storage } from '../../services/storage/state.ts';
import type { Tab } from '../../ui/index.ts';
import { Button, Notice, StopButton, Tabs } from '../../ui/index.ts';
import { useBelt } from '../hooks.ts';
import { Knobs, StartButton, useStatus, useStopState } from './belt.tsx';
import styles from './Dock.module.css';

const TABS: readonly Tab<Page>[] = [{ id: 'train', label: 'Hoy', icon: 'today' }, { id: 'route', label: 'Rutas', icon: 'routes' }, { id: 'desk', label: 'Trabajar', icon: 'work' }, { id: 'data', label: 'Datos', icon: 'data' }, { id: 'more', label: 'Ajustes', icon: 'settings' }];

export function Notices() {
  const { cut, message, note, pickAny, wanted } = useBelt(s => ({ cut: s.cut, message: s.message, note: s.note, pickAny: s.pickAny, wanted: s.wanted })), troubles = useStore(storage, s => s.troubles), trouble = Object.values(troubles).find(Boolean);
  return <>
    {trouble && <Notice tone="alert" id="problema">{trouble}</Notice>}
    {cut && <Notice tone="danger" id="corte">Conexión perdida. La cinta puede seguir en marcha: párala con su mando.</Notice>}
    {note.text && <Notice tone={note.alarm ? 'danger' : 'info'} id="aviso-cinta">{note.text}</Notice>}
    {message && <Notice id="mensaje" action={pickAny && !wanted && <Button onPress={() => void connect(true)}>Ver todos</Button>}>{message}</Notice>}
  </>;
}

function BeltBar() {
  const [tuning, setTuning] = useState(false), { linked, control, cut, kmh } = useBelt(s => ({ linked: s.linked, control: s.control, cut: s.cut, kmh: s.live.kmh ?? 0 })), stop = useStopState(), status = useStatus();
  if (!linked && !cut) return null;
  const moving = control && kmh > 0;
  return <div className={styles.bar} data-testid="mandos">
    {tuning && moving && <div className={styles.knobs}><Knobs /></div>}
    {cut ? <Button kind="walk" icon="belt" onPress={retry}>Reintentar</Button> : moving ? <Button kind="walk" icon={tuning ? 'done' : 'tune'} onPress={() => { setTuning(!tuning); }}>{tuning ? 'Listo' : status.replace(/ y .*/, '')}</Button> : control ? <StartButton /> : <span />}
    <StopButton side state={stop} onStop={() => void halt()} />
  </div>;
}

// tabs: mientras se valora una sesión no hay a dónde ir.
export function Dock({ tabs }: { tabs: boolean }) {
  const ref = useRef<HTMLDivElement>(null), page = useStore(nav, s => s.page);
  useLayoutEffect(() => {
    const e = ref.current; if (!e || !('ResizeObserver' in window)) return;
    const fit = new ResizeObserver(() => { document.documentElement.style.setProperty('--dock', `${e.offsetHeight}px`); }); fit.observe(e); return () => { fit.disconnect(); };
  }, []);
  return <div ref={ref} className={styles.dock}><Notices /><BeltBar />{tabs && <Tabs tabs={TABS} current={page} onGo={go} />}</div>;
}
