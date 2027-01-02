// Tu viaje: por dónde vas y cuánto falta para la próxima parada. Si no hay ninguno, se elige aquí.
import { startTrip, sayLong, TRIPS } from '../../domain/trip.ts';
import { change } from '../../services/storage/save.ts';
import { Fold, Meter, Row, Rows, Section, Stack } from '../../ui/index.ts';
import { useDays, useMe, useNow, useTrip } from '../hooks.ts';

function Choices() {
  const days = useDays(), trips = useMe(me => me.trip), now = new Date(useNow()), here = useTrip();
  return <Rows id="viajes">{TRIPS.filter(x => here?.over || x.id !== here?.trip.id).map(x => <Row key={x.id} title={x.n} hint={sayLong(x, days, now)} onPress={() => { change({ trip: startTrip(trips, x.id, now) }); }} />)}</Rows>;
}
export function TripBox() {
  const trip = useTrip();
  if (!trip) return <Section title="Tu viaje" hint="Elige una meta. Todo lo que camines te acerca, también trabajando."><Choices /></Section>;
  const { trip: { n, total }, done, figure, unit, text, over } = trip;
  return <Section title="Tu viaje" hint={n}><Stack gap="s"><Meter id="viaje" label="Tu viaje" value={done} max={total} figure={figure} unit={unit}>{text}</Meter>{over ? <Choices /> : <Fold title="Cambiar de viaje" id="cambiar-viaje"><Choices /></Fold>}</Stack></Section>;
}
