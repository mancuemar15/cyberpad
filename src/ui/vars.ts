import type { CSSProperties } from 'react';
// Lo único que puede ir en style: números que cambian y que la hoja de estilos lee como variables.
export const vars = (x: Record<`--${string}`, number | string>) => x as CSSProperties;
export const join = (...x: (string | false | undefined)[]) => x.filter(Boolean).join(' ');
