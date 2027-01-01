import fs from 'node:fs';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

// Mete el código y los estilos dentro de index.html, para que cada versión llegue entera o no llegue: docs/adr/0003.
const oneFile = (): Plugin => ({
  name: 'un-solo-archivo', enforce: 'post', apply: 'build',
  generateBundle(_, bundle) {
    const page = bundle['index.html']; if (page?.type !== 'asset') throw new Error('Falta index.html');
    let html = String(page.source);
    const inline = (pattern: RegExp, by: string) => { if (!pattern.test(html)) throw new Error(`No encuentro ${pattern}`); html = html.replace(pattern, () => by); };
    for (const [name, file] of Object.entries(bundle)) {
      const at = name.replace(/[.]/g, '\\.');
      if (file.type === 'chunk') inline(new RegExp(`<script type="module"[^>]*src="[^"]*${at}"></script>`), `<script type="module">\n${file.code.replaceAll('</script', '<\\/script').trim()}\n</script>`);
      else if (name.endsWith('.css')) inline(new RegExp(`<link rel="stylesheet"[^>]*href="[^"]*${at}">`), `<style>\n${String(file.source).replaceAll('url(../', 'url(./').trim()}\n</style>`);
      else continue;
      delete bundle[name];
    }
    page.source = html;
    const kb = Math.round(html.length / 1024); if (kb > 700) throw new Error(`index.html pesa ${kb} KB. El límite es 700.`);
  },
});

// Cinta simulada, solo con «npm run sim»: docs/bluetooth.md. La base de datos de verdad queda bloqueada.
const simulator = (): Plugin => ({
  name: 'simulador', apply: 'serve',
  configureServer(server) { server.middlewares.use((_, r, next) => { r.setHeader('content-security-policy', "connect-src 'self' ws:"); next(); }); },
  transformIndexHtml: () => [{ tag: 'script', attrs: { src: '/sim/cinta.js' }, injectTo: 'head-prepend' }, { tag: 'script', attrs: { type: 'module', src: '/sim/panel.js' }, injectTo: 'body' }],
});

export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), oneFile(), mode === 'sim' && simulator()],
  build: { target: ['safari16.4', 'chrome111'], cssTarget: ['safari17.5', 'chrome123'], assetsInlineLimit: 0, modulePreload: false },
  css: { modules: { localsConvention: 'camelCaseOnly' } },
  test: { environment: 'jsdom', include: ['src/**/*.test.{ts,tsx}'], setupFiles: fs.existsSync('src/setup-tests.ts') ? ['src/setup-tests.ts'] : [], restoreMocks: true, css: { modules: { classNameStrategy: 'non-scoped' } } },
}));
