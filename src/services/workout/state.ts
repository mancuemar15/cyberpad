import { createStore } from 'zustand/vanilla';
import type { Day } from '../../domain/days.ts';
import type { Shape } from '../../domain/shape.ts';
import type { Surprise } from '../../domain/surprise.ts';
import type { Pace } from '../../domain/week.ts';
import type { Leg, Workout } from '../../domain/workout.ts';

// Sesión en marcha. Se guarda con los datos para recuperarla al recargar, así que su forma también es un contrato.
export interface Run {
  work: Workout; start: number; custom: boolean; i: number;   // entreno, hora de empezar, si es pegado y qué sesión del plan era
  el: number; last: number;                                // segundos recorridos del entreno y última vez que se miró el reloj
  sec: number; km: number; up: number; kcal: number; steps: number;   // lo caminado
  counts: boolean; real: boolean; loose: Day | null;        // si la cinta da pasos, si hay datos medidos y lo apuntado al día sin cinta
  p: readonly Pace[];                                      // cambios de ritmo
  vest?: number;                                           // kilos del chaleco, si se lleva
  plan?: readonly Leg[]; level?: number;                   // si se ha cambiado de nivel: los tramos previstos y el nivel de ahora
  offer?: Surprise & { until: number }; asked?: boolean; taken?: Surprise['kind'];   // la sorpresa que espera respuesta, hasta qué segundo, si ya ha salido y si se aceptó
  paused: boolean; over?: boolean; idle?: boolean;          // en pausa, terminada sin valorar y esperando a que arranque la banda
  seg: number; warned: number;                             // último tramo anunciado y avisado
  still?: number; since?: number; done?: number; at?: number;   // desde cuándo está quieta o en marcha, último tramo mandado a la cinta y cuándo
}
// said: último aviso, para el lector de pantalla. Para la próxima sesión, vest: kilos del chaleco, y eased: si se ha pedido ajustar la cuesta a él
// (nada: aún no se ha contestado y vale lo recomendado). more: minutos de más, o la corta. shape: la forma elegida.
export const runs = createStore<{ run: Run | null; said: string; vest: number; eased: boolean | null; more: number; shape: Shape }>(() => ({ run: null, said: '', vest: 0, eased: null, more: 0, shape: 'down' }));
