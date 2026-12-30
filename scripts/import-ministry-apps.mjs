// Copies the three offline ministry apps from the Android project (which is only read) and fits them to the web.
// Run: node scripts/import-ministry-apps.mjs "D:/Projects/Life Giving Gospel Centre"
import { createHash } from 'node:crypto';
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const from = join(process.argv[2], 'app/src/main/assets/ministry_apps');
const root = fileURLToPath(new URL('..', import.meta.url));
const to = join(root, 'public/ministry_apps');

/** Exit button, links and history. The app runs in a frame inside ours, so it must not add history entries. */
const BRIDGE = `<script>
window.AndroidBridge={exitApp:function(){if(parent!==window)parent.dispatchEvent(new parent.CustomEvent("ministry-exit"));else location.href="../../"}};
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(!a||e.defaultPrevented)return;var h=a.getAttribute("href");
if(h.length>1&&h[0]==="#"&&!a.target){e.preventDefault();location.replace(h)}else if(/^https?:/.test(h)){a.target="_blank";a.rel="noopener"}});
</script>`;

function change(html, pattern, replacement) {
  const out = html.replaceAll(pattern, replacement);
  if (out === html) throw new Error(`Nothing matched ${pattern}`);
  return out;
}

/** Font rules from the npm packages, with the files copied next to the app. */
async function fonts(app, wanted) {
  await mkdir(join(to, app, 'webfonts'), { recursive: true });
  let css = '';
  for (const name of wanted) {
    const [pack, file] = name.split('/');
    const folder = join(root, 'node_modules/@fontsource', pack);
    const rule = await readFile(join(folder, `${file}.css`), 'utf8');
    const woff2 = rule.match(/files\/([\w-]+\.woff2)/)[1];
    await cp(join(folder, 'files', woff2), join(to, app, 'webfonts', woff2));
    css += rule.replace(/src:[^;]+;/, `src: url(webfonts/${woff2}) format("woff2");`);
  }
  return `<style>${css.replace(/\s+/g, ' ')}</style>`;
}

const GOOGLE = /<link[^>]+fonts\.(?:googleapis|gstatic)\.com[^>]*>/g;
const apps = {
  async bible_maps(html) {
    const css = await fonts('bible_maps', [
      ...['400', '500', '600', '700'].flatMap((w) => [`mukta-malar/tamil-${w}`, `mukta-malar/latin-${w}`]),
      ...['400', '400-italic'].flatMap((w) => [`tiro-tamil/tamil-${w}`, `tiro-tamil/latin-${w}`]),
    ]);
    return change(html, GOOGLE, '').replace('</title>', `</title>${css}`);
  },
  async silent_christian(html) {
    html = change(html, GOOGLE, ''); // Its fonts folder already holds these fonts.
    html = change(html, /<link rel="manifest"[^>]*>/g, '');
    return change(html, '"serviceWorker" in navigator && (location', 'false && (location'); // Our own service worker is used.
  },
  async kids_bible(html) {
    // Android shows Roboto here because its first-choice fonts are not on the phone.
    const css = await fonts('kids_bible', [
      ...['400', '600', '700', '800'].flatMap((w) => [`roboto/latin-${w}`, `noto-sans-tamil/tamil-${w}`]),
    ]);
    html = change(html, '--f-display:"Baloo 2"', '--f-display:"Roboto","Noto Sans Tamil","Baloo 2"');
    html = change(html, '--f-body:"Nunito"', '--f-body:"Roboto","Noto Sans Tamil","Nunito"');
    html = change(html, /location\.hash = ([^;]+);/g, 'location.replace("#"+String($1).replace(/^#/,""));');
    return html.replace('</title>', `</title>${css}`);
  },
};

async function list(folder, prefix = '') {
  const out = [];
  for (const e of await readdir(folder, { withFileTypes: true })) {
    if (e.isDirectory()) out.push(...(await list(join(folder, e.name), `${prefix}${e.name}/`)));
    else out.push(prefix + e.name);
  }
  return out.sort();
}

for (const [app, fit] of Object.entries(apps)) {
  await rm(join(to, app), { recursive: true, force: true });
  await cp(join(from, app), join(to, app), { recursive: true });
  const page = join(to, app, 'index.html');
  const html = await fit(await readFile(page, 'utf8'));
  await writeFile(page, html.replace('<head>', `<head>${BRIDGE}`));
  if (app === 'silent_christian') await rm(join(to, app, 'manifest.json'));

  // What to keep on the phone, and a version that changes with any file.
  const files = await list(join(to, app));
  const hash = createHash('sha256');
  for (const f of files) hash.update(f).update(await readFile(join(to, app, f)));
  await writeFile(join(to, app, 'files.json'), JSON.stringify({ version: hash.digest('hex').slice(0, 12), files }));
  console.log(app, files.length, 'files');
}
