import { FileTrigger } from 'react-aria-components';
import type { IconName } from '../Icon/Icon.tsx';
import { Button } from '../Button/Button.tsx';

// Elegir un archivo del aparato. El mismo se puede elegir dos veces seguidas.
export function FileButton({ children, icon, onFile }: { children: string; icon?: IconName; onFile: (file: File) => void }) {
  return <FileTrigger onSelect={files => { const f = files?.[0]; if (f) onFile(f); }}><Button {...icon && { icon }}>{children}</Button></FileTrigger>;
}
