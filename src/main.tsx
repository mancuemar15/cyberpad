import { createRoot } from 'react-dom/client';
import { App } from './screens/App.tsx';
import { start } from './services/start.ts';
import { guardTaps } from './ui/tap.ts';
import './styles/base.css';

guardTaps();
void start();                                              // lo guardado se lee antes de dibujar: la pantalla nace ya con sus datos
const root = document.getElementById('app'); if (root) createRoot(root).render(<App />);
