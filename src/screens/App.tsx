import { Fragment } from 'react';
import { useStore } from 'zustand';
import type { Page } from '../services/nav/state.ts';
import { nav } from '../services/nav/state.ts';
import { storage } from '../services/storage/state.ts';
import { runs } from '../services/workout/state.ts';
import { Shell } from '../ui/index.ts';
import { Dock } from './belt/Dock.tsx';
import { Data } from './data/Data.tsx';
import { SessionPage } from './data/SessionPage.tsx';
import { Elsewhere } from './Elsewhere.tsx';
import { Finished } from './finished/Finished.tsx';
import { RoutePage } from './routes/RoutePage.tsx';
import { Routes } from './routes/Routes.tsx';
import { Settings } from './settings/Settings.tsx';
import { Today } from './today/Today.tsx';
import { Walk } from './walk/Walk.tsx';
import { Work } from './work/Work.tsx';

const PAGES: Record<Page, () => React.ReactNode> = { train: Today, route: Routes, desk: Work, data: Data, more: Settings };
export function App() {
  const turn = useStore(storage, s => s.turn), run = useStore(runs, s => s.run), { page, routeOpen, session, visit } = useStore(nav), Current = PAGES[page];
  if (turn !== 'free') return <Shell><Elsewhere taken={turn === 'taken'} /></Shell>;
  if (run && !run.over) return <Walk run={run} />;
  const shown = run ? <Finished run={run} /> : page === 'route' && routeOpen ? <RoutePage /> : page === 'data' && session ? <SessionPage session={session} /> : <Current />;
  return <Shell dock={<Dock tabs={!run} />}><Fragment key={visit}>{shown}</Fragment></Shell>;   // cada visita empieza por arriba
}
