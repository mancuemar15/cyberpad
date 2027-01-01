import { createStore } from 'zustand/vanilla';
import type { Live } from '../../domain/ftms.ts';
import type { Range } from '../../domain/limits.ts';
import { LIMIT } from '../../domain/limits.ts';

export interface BeltState {
  wanted: boolean; busy: boolean; linked: boolean;         // se quiere conectar, hay una conexión en curso y está conectada y mandando datos
  cut: boolean;                                            // se ha perdido la conexión y puede seguir en marcha
  demo: boolean;
  control: boolean; owned: boolean;                        // admite órdenes y ha dado permiso
  doing: 'starting' | 'stopping' | null; armed: boolean;   // armed: un toque más y arranca
  live: Live; lastPacket: number; now: number;             // último mensaje, cuándo llegó y el reloj, que avanza cada segundo
  target: { kmh?: number; inc?: number };                  // a dónde va, contando lo pedido que aún no ha salido
  cap: { kmh: Range; inc: Range };
  message: string; note: { text: string; alarm: boolean }; // de la conexión y de las órdenes
  pickAny: boolean;                                        // ofrecer la lista de todos los aparatos
  card: Readonly<Record<string, string>>;                  // ficha técnica
}
export const belt = createStore<BeltState>(() => ({
  wanted: false, busy: false, linked: false, cut: false, demo: false, control: false, owned: false, doing: null, armed: false,
  live: {}, lastPacket: 0, now: Date.now(), target: {}, cap: { ...LIMIT }, message: '', note: { text: '', alarm: false }, pickAny: false, card: {},
}));

const FRESH = 3500;                                        // ms: con datos más viejos no se mandan órdenes de velocidad ni cuesta
export const isMoving = (s: BeltState, now = Date.now()) => s.linked && s.control && (s.live.kmh ?? 0) > 0 && now - s.lastPacket < FRESH && s.doing !== 'stopping';
export const say = (message: string) => { if (belt.getState().message !== message) belt.setState({ message }); };
export const addToCard = (more: Record<string, string>) => { belt.setState(s => ({ card: { ...s.card, ...more } })); };
