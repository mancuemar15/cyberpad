// Sirve la web ya compilada con la cinta simulada, para fotografiarla y medirla. Para desarrollar: npm run sim.
// La base de datos de verdad está bloqueada: nada de lo que se haga aquí llega a ella.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };

// Devuelve el servidor ya escuchando. port 0 elige uno libre.
export function serve(port = 0, root = path.join(ROOT, 'dist')) {
  const srv = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]), sim = url === '/sim/cinta.js', base = sim ? ROOT : root, file = path.resolve(base, `.${url === '/' ? '/index.html' : url}`);
    if (!file.startsWith(base) || !fs.existsSync(file) || fs.statSync(file).isDirectory() || url === '/sw.js') { r.statusCode = 404; r.end('No está'); return; }   // sin service worker: aquí siempre se ve lo último
    r.setHeader('content-type', TYPES[file.split('.').pop()] || 'text/plain'); r.setHeader('cache-control', 'no-store');
    r.setHeader('content-security-policy', "connect-src 'self'");   // ni Supabase ni nada de fuera
    const body = fs.readFileSync(file);
    r.end(url === '/' ? String(body).replace('<head>', '<head><script src="/sim/cinta.js"></script>') : body);
  });
  return new Promise(ok => { srv.listen(port, '127.0.0.1', () => ok(srv)); });
}
