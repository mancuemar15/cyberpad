// Lo que dice el suelo en cada momento. Todos miden lo mismo.
import { ZONES } from '../../domain/effort.ts';
import { clock, dec, num } from '../../domain/format.ts';
import type { Moment, Turn } from '../../domain/moment.ts';
import { WARNING } from '../../domain/moment.ts';
import { OPEN } from '../../domain/surprise.ts';
import { goal } from '../../domain/workout.ts';
import { connect } from '../../services/belt/connection.ts';
import type { Run } from '../../services/workout/state.ts';
import { Button, Countdown, Facts, Ground, Icon, Trail } from '../../ui/index.ts';
import { Knobs } from '../belt/belt.tsx';
import { useBelt, useMe } from '../hooks.ts';
import { Level } from './Level.tsx';
import styles from './grounds.module.css';

const steps = (run: Run) => run.counts ? num(run.steps) : '–';
export function GoGround({ run, moment: m }: { run: Run; moment: Moment }) {
  return <Ground inc={m.inc} zone={m.zone}>
    <div className={styles.head}><div><h2>{ZONES[m.zone].name}</h2><p className={styles.time} data-testid="llevas">Llevas <b>{clock(Math.floor(run.sec))}</b></p></div><p className={styles.steps} data-testid="pasos"><b>{steps(run)}</b>pasos</p></div>
    <p className={styles.line}>{m.hint}</p>
    <div className={styles.trail}><Trail legs={run.work.t} at={run.el / 60} /></div>
  </Ground>;
}

const Arrow = ({ to }: { to: Turn }) => to === 'same' ? null : <Icon name={to} size="l" />;
export function SoonGround({ moment: { left, next, itself, turn, inc } }: { moment: Moment }) {
  if (!next) return null;
  const when = `${left} ${left === 1 ? 'segundo' : 'segundos'}`;
  return <Ground tone="ink" inc={inc}>
    <h2 className={styles.heading}>{itself ? `Cambia en ${when}` : `En ${when}, cambia a`}</h2>
    <p className={styles.to}><b><Arrow to={turn.kmh} />{dec(next[1], 1)} <small>km/h</small></b><b><Arrow to={turn.inc} />{next[2]} %</b></p>
    <Countdown left={left / WARNING} />
  </Ground>;
}

// Una sorpresa: se acepta con un toque o se va sola.
export function OfferGround({ run, offer }: { run: Run; offer: NonNullable<Run['offer']> }) {
  const left = Math.max(0, offer.until - run.el);
  return <Ground tone="raised">
    <h2>{offer.ask}</h2>
    <p className={styles.line}>{offer.text}</p>
    <p className={styles.time}>Es opcional. Luego sigue lo que tocaba.</p>
    <Countdown left={left / OPEN} />
  </Ground>;
}

export function HeldGround({ run }: { run: Run }) {
  const { linked, still } = useBelt(s => ({ linked: s.linked, still: s.live.kmh === 0 })), kg = useMe(me => me.kg);
  return <Ground tone="raised">
    <h2>En pausa</h2>
    <Facts items={[['pasos', steps(run)], ['km', dec(run.km, 2)], ['m subida', num(run.up)], ['kcal', kg ? num(run.kcal) : '–']]} />
    <p className={styles.line}>Llevas {clock(Math.floor(run.sec))}. {!linked ? 'El cronómetro está parado.' : still ? 'La banda está parada.' : 'La banda sigue en marcha.'}</p>
  </Ground>;
}

export function WaitGround({ moment: { leg } }: { moment: Moment }) {
  const { control, note } = useBelt(s => ({ control: s.control, note: s.note.text }));
  return <Ground tone="raised">
    <h2>Banda parada</h2>
    <p>{note || (control ? 'Colócate y pulsa Arrancar dos veces.' : 'Arráncala con el mando cuando quieras.')}</p>
    <p className={styles.line}>Después, {goal(leg)}</p>
  </Ground>;
}

export function CutGround() {
  const message = useBelt(s => s.message);
  return <Ground tone="danger" role="alert">
    <div><h2>Conexión perdida</h2><p>La cinta puede seguir en marcha. Párala con su mando o con sus botones.</p></div>
    <p className={styles.line}>{message}</p>
  </Ground>;
}

// Ajustar, en el móvil. En el ordenador los mandos están siempre a la vista.
// Nivel: un toque cambia lo que queda. A mano: velocidad y cuesta, solo en este tramo.
export type Page = 'level' | 'hand';
export function TuneGround({ run, page }: { run: Run; page: Page }) {
  const { control, message } = useBelt(s => ({ control: s.control, message: s.message }));
  if (page === 'level') return <Ground tone="raised" flat><Level run={run} /></Ground>;
  return <Ground tone="raised" flat>{control ? <Knobs /> : <><h2>Sin cinta conectada</h2><p className={styles.clamp}>{message || 'Cambia el ritmo con el mando, o conéctala.'}</p><Button icon="belt" onPress={() => void connect()}>Conectar</Button></>}</Ground>;
}
