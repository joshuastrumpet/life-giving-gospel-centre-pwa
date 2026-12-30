import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import preact from '@preact/preset-vite';
import { defineConfig, type Plugin } from 'vitest/config';
import { version } from './package.json';

/** Writes sw.js with the list of files that make up the app, so it opens offline. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    // Runs last, because index.html is added late.
    writeBundle: {
      order: 'post',
      handler({ dir }, bundle) {
        const hash = createHash('sha256');
        const files: string[] = [];
        for (const [name, file] of Object.entries(bundle)) {
          if (/\.(woff|map)$/.test(name)) continue; // Every supported browser uses woff2.
          files.push(name);
          hash.update(file.type === 'chunk' ? file.code : file.source);
        }
        const open = ['church_logo.png', 'manifest.webmanifest'];
        for (const folder of ['icons', 'images']) open.push(...readdirSync(`public/${folder}`).map((f) => `${folder}/${f}`));
        for (const f of open) hash.update(readFileSync(`public/${f}`));
        files.push(...open);

        const template = readFileSync('src/pwa/sw.js', 'utf8');
        hash.update(template);
        if (!files.includes('index.html')) throw new Error('index.html is missing from the offline files');
        const source = template.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace('__FILES__', JSON.stringify(files));
        writeFileSync(`${dir}/sw.js`, source);
      },
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [preact(), serviceWorker()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  test: { include: ['src/**/*.test.ts'] },
  build: { target: ['es2020', 'safari16.4'] },
});
