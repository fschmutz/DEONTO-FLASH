// Surface du site : ce que Pages publie (SITE dans ci.yml), ce que le service
// worker met en cache (COQUE et CACHE dans sw.js) et la version annoncée
// (js/version.js, version.json) doivent rester alignés. Un CACHE inchangé après
// une montée de version laisse les visiteurs sur l'ancienne coque : sw.js ne
// change pas, le navigateur n'installe pas de nouveau service worker.

import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');

function listeSite() {
  const ci = lire('.github/workflows/ci.yml');
  const bloc = ci.match(/<<'SITE'\n([\s\S]*?)\n\s*SITE\n/);
  assert.ok(bloc, 'ci.yml : bloc SITE introuvable');
  return bloc[1].split('\n').map((l) => l.trim()).filter(Boolean);
}

function serviceWorker() {
  const sw = lire('sw.js');
  const cache = sw.match(/const CACHE = '([^']+)';/);
  const coque = sw.match(/const COQUE = \[([\s\S]*?)\];/);
  assert.ok(cache && coque, 'sw.js : CACHE ou COQUE introuvable');
  const entrees = [...coque[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  return { cache: cache[1], coque: entrees };
}

const versionApp = () => lire('js/version.js').match(/APP_VERSION = '([^']+)'/)[1];

test('chaque chemin de SITE existe', () => {
  const site = listeSite();
  assert.ok(site.length > 0);
  for (const chemin of site) assert.ok(existsSync(join(RACINE, chemin)), `SITE : ${chemin} absent`);
});

test('chaque fichier de la coque existe et est publié par SITE', () => {
  const site = new Set(listeSite());
  for (const entree of serviceWorker().coque) {
    if (entree === './') continue;
    const chemin = entree.replace(/^\.\//, '');
    assert.ok(existsSync(join(RACINE, chemin)), `COQUE : ${entree} absent`);
    assert.ok(site.has(chemin.split('/')[0]), `COQUE : ${entree} hors de SITE`);
  }
});

test('APP_VERSION et version.json annoncent la même version', () => {
  assert.equal(JSON.parse(lire('version.json')).version, versionApp());
});

test('le nom du cache suit la version', () => {
  assert.equal(serviceWorker().cache, `deonto-flash-${versionApp()}`);
});

test('chaque module de js/, données comprises, est dans la coque', () => {
  const { coque } = serviceWorker();
  for (const f of readdirSync(join(RACINE, 'js'), { recursive: true }).filter((n) => n.endsWith('.js'))) {
    assert.ok(coque.includes(`./js/${f}`), `COQUE : js/${f} absent, l'application casse hors ligne`);
  }
});
