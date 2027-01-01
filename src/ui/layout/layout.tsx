import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { Button } from '../Button/Button.tsx';
import type { IconName } from '../Icon/Icon.tsx';
import { Icon } from '../Icon/Icon.tsx';
import { Button as Aria } from 'react-aria-components';
import { join } from '../vars.ts';
import styles from './layout.module.css';

const GAP = { s: styles.near, m: styles.apart, l: styles.far };   // dentro de un grupo, entre grupos y entre secciones
export function Stack({ children, gap = 'm' }: { children: ReactNode; gap?: keyof typeof GAP }) { return <div className={join(styles.stack, GAP[gap])}>{children}</div>; }
export function Inline({ children }: { children: ReactNode }) { return <div className={styles.inline}>{children}</div>; }
// Botones iguales en una fila.
export function Equal({ children }: { children: ReactNode }) { return <div className={styles.equal}>{children}</div>; }
// Una columna en el móvil y dos en el ordenador: lo principal a la izquierda.
// below y beside son opcionales: en el ordenador van debajo de main y de side; en el móvil, detrás de los dos y en ese orden.
export function Sides({ main, side, below, beside }: { main: ReactNode; side: ReactNode; below?: ReactNode; beside?: ReactNode }) {
  return <div className={join(styles.sides, !!below && styles.four)}><div>{main}</div><div>{side}</div>{below && <div>{below}</div>}{beside && <div>{beside}</div>}</div>;
}

export function Section({ title, hint, children, id }: { title?: string; hint?: ReactNode; children?: ReactNode; id?: string }) {
  return <section className={join(styles.stack, styles.near)} data-testid={id}>{title && <h2 className={styles.heading}>{title}</h2>}{hint && <p className={styles.soft}>{hint}</p>}{children}</section>;
}
// Nombre de lo que se está viendo, debajo del de la pestaña.
export function Title({ children, hint, id }: { children: ReactNode; hint?: ReactNode; id?: string }) { return <div className={join(styles.stack, styles.near)}><h2 className={styles.title} data-testid={id}>{children}</h2>{hint && <p className={styles.soft}>{hint}</p>}</div>; }
export function Text({ children, soft = false, small = false, id }: { children: ReactNode; soft?: boolean; small?: boolean; id?: string }) { return <p className={join(styles.text, soft && styles.soft, small && styles.small)} data-testid={id}>{children}</p>; }
export function Code({ children, id }: { children: string; id?: string }) { return <pre className={styles.code} data-testid={id}>{children}</pre>; }

// El armazón de la web: el contenido arriba y lo que está siempre a mano abajo. Mide lo que la pantalla y no se desliza nunca; se desliza
// solo el contenido, por dentro. Así el navegador no encoge sus barras y la de abajo no se mueve: docs/adr/0013.
export function Shell({ children, dock }: { children: ReactNode; dock?: ReactNode }) {
  useEffect(() => {                                        // el teclado del iPhone empuja la página y a veces no la devuelve a su sitio
    const settle = () => { setTimeout(() => { if (window.scrollY || window.visualViewport?.offsetTop) window.scrollTo(0, 0); }, 100); };
    addEventListener('focusout', settle); return () => { removeEventListener('focusout', settle); };
  }, []);
  return <div className={styles.shell}>{children}{dock}</div>;
}

interface PageProps { title: string; status?: string; back?: { label: string; onPress: () => void }; action?: ReactNode; children: ReactNode }
// Pantalla con pestañas. Arriba, su nombre o cómo volver, y una acción. status: una línea que siempre ocupa su sitio, para no mover nada.
export function Page({ title, status, back, action, children }: PageProps) {
  return <main className={styles.scroll}><div className={styles.page}>
    <header className={styles.top}>{back ? <><Button kind="quiet" icon="back" onPress={back.onPress}>{back.label}</Button><h1 className={styles.only}>{title}</h1></> : <div><h1 className={styles.screen}>{title}</h1>{status !== undefined && <p className={join(styles.soft, styles.small)} role="status" data-testid="estado">{status}</p>}</div>}{action}</header>
    {children}
  </div></main>;
}

export interface Tab<T extends string> { id: T; label: string; icon: IconName }
export function Tabs<T extends string>({ tabs, current, onGo }: { tabs: readonly Tab<T>[]; current: T; onGo: (id: T) => void }) {
  return <nav className={styles.tabs} aria-label="Secciones">{tabs.map(t => <Aria key={t.id} className={join(styles.tab)} onPress={() => { onGo(t.id); }} {...t.id === current && { 'aria-current': 'page' }} data-testid={`ir-${t.id}`}><Icon name={t.icon} />{t.label}</Aria>)}</nav>;
}
