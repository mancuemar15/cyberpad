import type { Silhouette } from '../../domain/ridge.ts';
import { PressArea, Ridge, Steps } from '../../ui/index.ts';
import styles from './RouteCard.module.css';

// Una ruta en la lista: nombre, medidas, perfil y etapas hechas. Toda ella lleva a la ruta.
export function RouteCard({ name, about, route, done, onPress }: { name: string; about: string; route: Silhouette; done: readonly boolean[]; onPress: () => void }) {
  return <PressArea onPress={onPress}><span className={styles.name}>{name}</span><span className={styles.about}>{about}</span><Ridge route={route} label={`Perfil de ${name}`} />{done.length > 1 && <Steps done={done} />}</PressArea>;
}
