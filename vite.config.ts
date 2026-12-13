import { defineConfig } from 'vite';
import { copyFileSync, existsSync } from 'node:fs';
// round D: the site serves this repo's numbers.json (the one tools/make-numbers.mjs writes), copied in after the build
export default defineConfig({ base: './', build: { target: ['es2020', 'chrome87', 'safari14', 'firefox90'], outDir: 'site', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
  plugins: [{ name: 'numbers-json', apply: 'build', closeBundle() { if (existsSync('numbers.json')) copyFileSync('numbers.json', 'site/numbers.json'); } }] });
