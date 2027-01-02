import type { Moment } from '../../domain/moment.ts';
import { carryOn, retry } from '../../services/belt/connection.ts';
import { halt } from '../../services/belt/control.ts';
import { answerOffer, end, skip, togglePause } from '../../services/workout/session.ts';
import type { Run } from '../../services/workout/state.ts';
import { Button, Notice, StopButton } from '../../ui/index.ts';
import { ConnectButton, Knobs, StartButton, useStopState } from '../belt/belt.tsx';
import { useBelt } from '../hooks.ts';
import { AutoSwitch } from '../session/session.tsx';
import { hasLevels, Level } from './Level.tsx';
import styles from './WalkDock.module.css';

// Botones del entreno. Encima, dos según el momento; debajo, Parar, siempre en el mismo sitio.
export function WalkDock({ moment: { phase }, run, offered, tuning, onTune, onHand, wide }: { moment: Moment; run: Run; offered: boolean; tuning: boolean; onTune: (on: boolean) => void; onHand?: () => void; wide: boolean }) {
  const { control, note } = useBelt(s => ({ control: s.control, note: s.note })), stop = useStopState(), desk = !!run.work.desk;
  const pause = <Button kind="walk" icon={run.paused ? 'play' : 'pause'} id="pausa" onPress={togglePause}>{run.paused ? 'Seguir' : 'Pausa'}</Button>, finish = <Button kind="walk" id="terminar" onPress={end}>Terminar</Button>;
  const next = <Button kind="walk" icon="skip" id="siguiente" onPress={skip}>Siguiente</Button>;
  return <footer className={styles.dock}>
    {note.text && phase !== 'wait' && <div className={styles.note}><Notice tone={note.alarm ? 'danger' : 'alert'} id="aviso-cinta">{note.text}</Notice></div>}
    {wide && <div className={styles.side}><AutoSwitch desk={desk} />{hasLevels(run) && phase !== 'cut' && <Level run={run} />}{control ? <Knobs /> : phase !== 'cut' && <ConnectButton />}</div>}
    <div className={styles.row}>{
      phase === 'cut' ? <><Button kind="walk" icon="belt" onPress={retry}>Reintentar</Button><Button kind="walk" id="seguir-sin" onPress={carryOn}>Usar el mando</Button></>
      : phase === 'held' ? <>{finish}{pause}</>
      : phase === 'wait' ? <>{finish}{control && <StartButton />}</>
      : tuning ? <>{onHand ? <Button kind="walk" icon="tune" onPress={onHand}>A mano</Button> : next}<Button kind="walk" icon="done" onPress={() => { onTune(false); }}>Listo</Button></>
      : offered ? <><Button kind="walk" icon="done" id="sorpresa-si" onPress={() => { answerOffer(true); }}>Vamos</Button><Button kind="walk" id="sorpresa-no" onPress={() => { answerOffer(false); }}>Hoy no</Button></>   // donde estaba Pausa va la respuesta que no cambia nada
      : <>{wide ? next : <Button kind="walk" icon="tune" onPress={() => { onTune(true); }}>Ajustar</Button>}{pause}</>
    }</div>
    <StopButton state={stop} onStop={() => void halt()} />
  </footer>;
}
