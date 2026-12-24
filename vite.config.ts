import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { type Connect, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Store addresses end in .com, which a server would take for a missing file. Here they open the app, as vercel.json does in production. */
const storeRoutes = (): Plugin => {
  const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
    if (req.url?.startsWith('/store/')) req.url = '/';
    next();
  };
  return {
    name: 'store-routes',
    configureServer: (server) => void server.middlewares.use(rewrite),
    configurePreviewServer: (server) => void server.middlewares.use(rewrite),
  };
};

/** Asks for the typeface with the page. Without this the first words appear in another font, and everything below them moves when it changes. */
const preloadFont = (): Plugin => ({
  name: 'preload-font',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle = {} }) {
      const font = Object.keys(bundle).find(
        (file) => extname(file) === '.woff2' && file.includes('figtree-latin-wght-normal'),
      );
      if (!font) throw new Error('The font is missing from the build');
      const attrs = {
        rel: 'preload',
        as: 'font',
        type: 'font/woff2',
        crossorigin: true,
        href: `/${font}`,
      };
      return [{ tag: 'link', attrs, injectTo: 'head' }];
    },
  },
});

export default defineConfig({
  plugins: [react(), storeRoutes(), preloadFont()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  worker: { format: 'es' },
  test: { include: ['src/**/*.test.ts'] },
});
