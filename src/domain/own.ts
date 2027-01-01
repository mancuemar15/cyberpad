// Las rutas añadidas por el usuario, de la más nueva a la más antigua, con la misma forma que las que trae la web.
import type { Group } from './routes.ts';
import { asGroup } from './gpx.ts';
import type { OwnRoute } from './saved.ts';

export const ownGroups = (routes: Readonly<Record<string, OwnRoute>>): Group[] => Object.entries(routes)
  .flatMap(([id, x]) => x.v ? [{ id, at: x.at, v: x.v }] : []).sort((a, b) => b.at - a.at).map(x => asGroup(x.id, x.v));
