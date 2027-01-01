// Perfil de altitud y mapa de una ruta, como trazos de SVG. Solo geometría.
import type { Zone } from './effort.ts';
import { slopeZone } from './effort.ts';
import type { Place } from './gpx.ts';
import type { Slope } from './routes.ts';

export interface Silhouette { km: number; up: number; k: readonly Slope[]; alt: readonly number[] }
export const RIDGE = { width: 400, height: 100 } as const;
const value = (a: readonly number[], i: number) => a[i] ?? 0;
const between = (a: readonly number[], x: number) => { const j = Math.min(a.length - 2, Math.max(0, Math.floor(x))); return value(a, j) + (value(a, j + 1) - value(a, j)) * (x - j); };

// Un trazo por tramo, con el color de su cuesta. on: dentro de la parte elegida.
export function ridge(r: Silhouette, from = 0, to = r.km): { d: string; zone: Zone; on: boolean }[] {
  const n = r.alt.length - 1, low = Math.min(...r.alt), tall = Math.max(40, Math.max(...r.alt) - low), x = (i: number) => (i / n * RIDGE.width).toFixed(1), y = (m: number) => (96 - (m - low) / tall * 86).toFixed(1);
  let pos = 0;
  return r.k.map(([km, grade]) => {
    const start = pos, a = Math.min(n, pos / r.km * n), b = Math.min(n, (pos += km) / r.km * n), inner = Array.from({ length: Math.max(0, Math.ceil(b) - Math.floor(a) - 1) }, (_, j) => Math.floor(a) + 1 + j).filter(j => j > a && j < b);
    return { zone: slopeZone(grade), on: pos > from + .01 && start < to - .01, d: `M${x(a)} ${RIDGE.height}${[a, ...inner, b].map(i => `L${x(i)} ${y(between(r.alt, i))}`).join('')}L${x(b)} ${RIDGE.height}Z` };
  });
}

// Una ruta sin archivo saca su perfil de las pendientes de sus etapas.
export function silhouetteOf(k: readonly Slope[]): Silhouette {
  const SAMPLES = 160, km = k.reduce((a, x) => a + x[0], 0); let pos = 0, h = 0, up = 0;
  const points = [[0, 0] as const, ...k.map(([d, g]) => { pos += d; h += d * g * 10; up += Math.max(0, d * g * 10); return [pos, h] as const; })];
  const alt = Array.from({ length: SAMPLES }, (_, i) => { const x = km * i / (SAMPLES - 1), j = Math.max(1, points.findIndex(p => p[0] >= x - 1e-9)), a = points[j - 1] ?? [0, 0], b = points[j] ?? a; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0] || 1); });
  return { km, up: Math.round(up), k, alt };
}

// Recorrido visto desde arriba, centrado y sin deformar. from y to van de 0 a 1.
export function trace(xy: readonly Place[], from: number, to: number, { width, height, margin }: { width: number; height: number; margin: number }) {
  const lat = xy.map(p => p[0]), lon = xy.map(p => p[1]), top = Math.max(...lat), bottom = Math.min(...lat), left = Math.min(...lon), right = Math.max(...lon), squash = Math.cos(top * Math.PI / 180);
  const scale = Math.min((width - margin * 2) / Math.max(1e-6, (right - left) * squash), (height - margin * 2) / Math.max(1e-6, top - bottom)), n = xy.length - 1;
  const line = (i: number, j: number) => xy.slice(i, j + 1).map(p => `${(width / 2 + (p[1] - (left + right) / 2) * squash * scale).toFixed(1)},${(height / 2 - (p[0] - (top + bottom) / 2) * scale).toFixed(1)}`).join(' ');
  return { all: line(0, n), now: line(Math.round(from * n), Math.max(Math.round(from * n) + 1, Math.round(to * n))) };
}
