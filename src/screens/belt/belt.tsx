// Piezas de la cinta que usan varias pantallas.
import { dec } from '../../domain/format.ts';
import { connect, disconnect } from '../../services/belt/connection.ts';
import { nudge, pressStart } from '../../services/belt/control.ts';
import { toggleDemo } from '../../services/belt/demo.ts';
import type { StopState } from '../../ui/index.ts';
import { Button, Stepper } from '../../ui/index.ts';
import { useBelt, useMoving } from '../hooks.ts';

const speed = (kmh?: number, inc?: number) => `${dec(kmh ?? 0, 1)} km/h${inc === undefined ? '' : ` y ${dec(inc, 0)} %`}`;
// Estado de la conexión en una línea. Siempre hay algo que decir, así que la línea nunca desaparece.
export const useStatus = () => useBelt(({ demo, linked, wanted, cut, live }) => demo ? `Demo: ${speed(live.kmh, live.inc)}` : cut ? 'Conexión perdida' : !linked ? wanted ? 'Conectando…' : 'Cinta sin conectar' : live.kmh ? speed(live.kmh, live.inc) : 'Cinta conectada');
export const useStopState = () => useBelt((s): StopState => !s.control ? 'far' : s.doing === 'stopping' ? 'stopping' : 'ready');

export function ConnectButton() {
  const { wanted, demo } = useBelt(s => ({ wanted: s.wanted, demo: s.demo }));
  return <Button icon={wanted || demo ? 'noBelt' : 'belt'} id="conectar" onPress={() => { if (demo) toggleDemo(); else if (wanted) disconnect(); else void connect(); }}>{demo ? 'Salir de la demo' : wanted ? 'Desconectar' : 'Conectar'}</Button>;
}

// Dos toques: el primero avisa, el segundo arranca.
export function StartButton() {
  const { armed, doing } = useBelt(s => ({ armed: s.armed, doing: s.doing }));
  return <Button kind="walk" icon="play" id="arrancar" disabled={doing !== null} onPress={pressStart}>{doing === 'starting' ? 'Arrancando…' : armed ? 'Toca otra vez' : 'Arrancar'}</Button>;
}

// Velocidad y cuesta. Solo actúan con la banda en marcha y datos recientes.
export function Knobs() {
  const moving = useMoving(), { target: { kmh, inc }, cap } = useBelt(s => ({ target: s.target, cap: s.cap }));
  return <>
    <Stepper label="velocidad" value={kmh === undefined ? '–' : dec(kmh, 1)} unit="km/h" onStep={by => { nudge({ kmh: by }); }} canDown={moving && (kmh ?? 0) > cap.kmh[0]} canUp={moving && (kmh ?? 99) < cap.kmh[1]} />
    <Stepper label="cuesta" value={inc === undefined ? '–' : `${dec(inc, 0)} %`} unit="cuesta" onStep={by => { nudge({ inc: by }); }} canDown={moving && (inc ?? 0) > cap.inc[0]} canUp={moving && (inc ?? 99) < cap.inc[1]} />
  </>;
}
