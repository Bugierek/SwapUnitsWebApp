import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from 'tailwindcss';
import siteTailwindConfig from '../tailwind.config';

// The app bundles the website's own code from ../src (unit data, conversion math, the finder, the
// converter and calculator components, translations), so a fix there reaches the app on its next
// build. React, Radix, lucide and the rest resolve from the root node_modules: this folder installs
// only Vite and Capacitor, so there is one React. Next.js isn't here; the few Next modules the
// components use are replaced by shims in src/shims (in-app navigation instead of Next's router),
// and so are the site's top bar and footer, which the app's own header and tab bar replace.

const appDir = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.resolve(appDir, '..');
const shim = (file: string) => path.resolve(appDir, 'src/shims', file);

// The converter's one styled-jsx tag (<style jsx global>, compiled by Next) becomes a plain <style>:
// its CSS is global either way, and React would warn about the jsx and global attributes.
const plainStyleTags: Plugin = {
  name: 'swapunits-plain-style-tags',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('.tsx') || !code.includes('<style jsx')) return null;
    return { code: code.replace(/<style jsx(?: global)?>/g, '<style>'), map: null };
  },
};

export default defineConfig({
  plugins: [plainStyleTags, react()],
  resolve: {
    alias: [
      { find: /^@\/i18n\/link$/, replacement: shim('link.tsx') },
      { find: /^next\/navigation$/, replacement: shim('next-navigation.ts') },
      { find: /^next\/link$/, replacement: shim('next-link.tsx') },
      { find: /^@\/components\/(site-topbar|footer)$/, replacement: shim('site-chrome.tsx') },
      { find: /^@\//, replacement: `${path.resolve(siteDir, 'src')}/` },
    ],
    dedupe: ['react', 'react-dom'],
  },
  define: {
    // Settings shows the versionName Android and Google Play show.
    __APP_VERSION__: JSON.stringify(/versionName "([^"]+)"/.exec(readFileSync(path.resolve(appDir, 'android/app/build.gradle'), 'utf8'))?.[1] ?? ''),
    // Read by modules the converter imports for types or helpers; the app never runs that server code.
    'process.env.FRANKFURTER_BASE_URL': 'undefined',
    'process.env.NEXT_PUBLIC_SITE_URL': JSON.stringify('https://swapunits.com'),
  },
  css: {
    postcss: {
      plugins: [
        tailwindcss({
          ...siteTailwindConfig,
          content: [
            path.resolve(siteDir, 'src/components/**/*.{ts,tsx}'),
            path.resolve(siteDir, 'src/lib/**/*.{ts,tsx}'),
            path.resolve(appDir, 'src/**/*.{ts,tsx}'),
          ],
        }),
      ],
    },
  },
  server: {
    port: 5174,
    // In a desktop browser the API calls go to the live site through this proxy; in the app,
    // src/native.ts points them at swapunits.com and Capacitor's native HTTP fetches them.
    proxy: { '/api': { target: 'https://swapunits.com', changeOrigin: true } },
    fs: { allow: [siteDir] },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    target: 'es2020',
    chunkSizeWarningLimit: 2500,
  },
});
