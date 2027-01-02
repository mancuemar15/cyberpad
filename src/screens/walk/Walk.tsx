// Pantalla de entreno. Se lee andando: nada cambia de sitio y Parar está siempre. Reglas: docs/workout-screen.md y docs/adr/0011.
import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { clock, dec, remaining } from '../../domain/format.ts';
import type { Moment } from '../../domain/moment.ts';
import { momentOf } from '../../domain/moment.ts';
import type { Run } from '../../services/workout/state.ts';
import { runs } from '../../services/workout/state.ts';
import { isAuto, toggleAuto } from '../../services/workout/session.ts';
import { Announce, Button, Figure, Icon } from '../../ui/index.ts';
import { useBelt, useLoad, useMe, useTrip, useWide } from '../hooks.ts';
import type { Page } from './grounds.tsx';
import { hasLevels } from './Level.tsx';
import { CutGround, GoGround, HeldGround, OfferGround, SoonGround, TuneGround, WaitGround } from './grounds.tsx';
import styles from './Walk.module.css';
import { WalkDock } from './WalkDock.tsx';

const IDLE = 20000;                                        // ms sin tocar nada tras los que Ajustar se cierra solo
// Ajustar abierto o cerrado. Se cierra solo al rato, y siempre que deje de tener sentido.
function useTuning(allowed: boolean, level: unknown) {
  const [open, set] = useState(false), target = useBelt(s => s.target);
  useEffect(() => { if (!open) return; const t = setTimeout(() => { set(false); }, IDLE); return () => { clearTimeout(t); }; }, [open, target.kmh, target.inc, level]);
  if (open && !allowed) set(false);
  return [open && allowed, set] as const;
}

function Top({ moment, name, tuning, desk, onLevel }: { moment: Moment; name: string; tuning: boolean; desk: boolean; onLevel: (() => void) | null }) {   // onLevel: a mano, para volver a los niveles
  const linked = useBelt(s => s.linked), auto = useMe(() => isAuto(desk)), cut = moment.phase === 'cut';
  return <div className={styles.top}>
    {linked ? <span className={styles.dot} /> : <Icon name="noBelt" />}<h1>{cut ? 'Sin conexión' : name}</h1>
    {tuning && onLevel ? <Button kind="quiet" onPress={onLevel}>Nivel</Button> : tuning ? <Button kind="quiet" onPress={() => { toggleAuto(desk); }}>{`Cambios automáticos: ${auto ? 'sí' : 'no'}`}</Button> : <span>{moment.old ? `Dato de hace ${moment.old < 100 ? `${moment.old} s` : `${Math.round(moment.old / 60)} min`}` : remaining(moment.rest)}</span>}
  </div>;
}

export function Walk({ run }: { run: Run }) {
  const { linked, control, cut, live, lastPacket } = useBelt(s => ({ linked: s.linked, control: s.control, cut: s.cut, live: s.live, lastPacket: s.lastPacket })), desk = !!run.work.desk, auto = useMe(() => isAuto(desk)), load = useLoad(run.vest), trip = useTrip(run), said = useStore(runs, s => s.said), wide = useWide();
  const moment = momentOf({ run, belt: { linked, control, cut, kmh: live.kmh, inc: live.inc, age: Math.max(0, run.last - lastPacket) }, auto, now: run.last, load }), { phase, old } = moment, going = phase === 'go' || phase === 'soon';
  const [tuning, tune] = useTuning(going && !wide, run.level), panel = tuning && phase === 'go', levels = hasLevels(run), [chosen, turn] = useState<Page>('level'), page = levels ? chosen : 'hand';
  // Ajustar abre por lo que hace falta: si la cinta no va a lo que toca, o no está conectada, los mandos.
  const open = (on: boolean) => { if (on) turn(moment.off || !control ? 'hand' : 'level'); tune(on); };
  const offer = phase === 'go' && !tuning && linked ? run.offer : undefined;
  const ground = panel ? <TuneGround run={run} page={page} /> : phase === 'cut' ? <CutGround /> : phase === 'held' ? <HeldGround run={run} /> : phase === 'wait' ? <WaitGround moment={moment} /> : phase === 'soon' ? <SoonGround moment={moment} /> : offer ? <OfferGround run={run} offer={offer} /> : <GoGround run={run} moment={moment} />;
  return <main className={styles.walk} data-testid="caminando">
    <div className={styles.view}>
      <Top moment={moment} name={trip?.short || run.work.n} tuning={panel} desk={desk} onLevel={levels && page === 'hand' ? () => { turn('level'); } : null} />
      <section className={styles.figures} aria-label="Ahora"><div className={styles.fit}>
        <Figure id="velocidad" size="xl" value={dec(moment.kmh, 1)} label={moment.measured ? 'km/h' : 'km/h, en el mando'} old={old > 0} />
        <div className={styles.pair}><Figure id="cuesta" size="l" value={`${dec(moment.inc, 0)} %`} label="cuesta" old={old > 0} /><Figure id="tiempo" size="l" value={clock(moment.left)} label={moment.last ? 'para terminar' : 'para el cambio'} old={old > 0} /></div>
      </div></section>
      {ground}
    </div>
    <WalkDock moment={moment} run={run} offered={!!offer} tuning={tuning} onTune={open} {...panel && page === 'level' && { onHand: () => { turn('hand'); } }} wide={wide} />
    <Announce>{said}</Announce>
  </main>;
}
