import { useHere } from '../services/storage/turn.ts';
import { Button, Empty, Page } from '../ui/index.ts';

// Solo funciona una pestaña a la vez. taken: otra se ha quedado el turno.
export function Elsewhere({ taken }: { taken: boolean }) {
  return <Page title="CyberPad"><div data-testid="otra-pestana">{taken
    ? <Empty title="Se está usando en otra pestaña">Para volver a usarla aquí, recarga la página.</Empty>
    : <Empty title="Ya está abierta en otra pestaña" action={<Button id="usar-aqui" onPress={useHere}>Usarla aquí</Button>}>Sigue en ella, o ciérrala y esta se pondrá en marcha sola. Si la cinta está en marcha y sigues aquí, la otra se desconecta de ella: ten el mando a mano.</Empty>}</div></Page>;
}
