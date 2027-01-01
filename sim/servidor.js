// Servidor de desarrollo con la cinta simulada: npm run sim, y abrir http://localhost:5173
//   ?datos   empieza con sesiones, días y una ruta de ejemplo
//   ?panel=0 sin el panel del simulador
// Sirve los archivos tal como están, sin empaquetar. La base de datos de verdad está bloqueada: nada de lo que se haga aquí llega a ella.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const INJECT = '<script src="/sim/cinta.js"></script><script type="module" src="/sim/panel.js"></script>\n<script type="module" src="js/main.js">';

// Devuelve el servidor ya escuchando. port 0 elige uno libre.
export function serve(port = 0, root = ROOT) {
  const srv = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]), sim = url.startsWith('/sim/'), file = path.resolve(sim ? ROOT : root, `.${url === '/' ? '/index.html' : url}`);
    if (!file.startsWith(sim ? ROOT : root) || !fs.existsSync(file) || fs.statSync(file).isDirectory() || url === '/sw.js') { r.statusCode = 404; return r.end('No está'); }   // sin service worker: aquí siempre se ve lo último
    r.setHeader('content-type', TYPES[file.split('.').pop()] || 'text/plain'); r.setHeader('cache-control', 'no-store');
    r.setHeader('content-security-policy', "connect-src 'self'");   // ni Supabase ni nada de fuera
    const body = fs.readFileSync(file);
    r.end(url === '/' ? String(body).replace('<script type="module" src="js/main.js">', INJECT) : body);
  });
  return new Promise(ok => srv.listen(port, '127.0.0.1', () => ok(srv)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const srv = await serve(Number(process.env.PORT) || 5173);
  console.log(`CyberPad con la cinta simulada: http://localhost:${srv.address().port}/?datos`);
}
