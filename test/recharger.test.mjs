// Bouton « Recharger » : il attend la nouvelle version, ne reste jamais sans effet, et ne
// touche ni aux workers ni aux caches des autres applications du site.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { rechargerDerniereVersion } from '../js/recharger.js';

/** Une inscription dont update() trouve un nouveau worker, déjà dans `etat`, ou aucun. */
function inscription(etat, place = 'installing') {
  const vu = { misesAJour: 0, desinscrit: 0 };
  const ecouteurs = [];
  const worker = etat && { state: etat, addEventListener: (_type, fn) => ecouteurs.push(fn) };
  return {
    vu,
    installing: null,
    waiting: null,
    async update() { vu.misesAJour++; if (worker) this[place] = worker; },
    async unregister() { vu.desinscrit++; },
    devient(suivant) { worker.state = suivant; ecouteurs.forEach((fn) => fn()); }
  };
}
const plusTard = () => new Promise((fini) => setImmediate(fini));

/** Appuie sur le bouton et compte les rechargements de la page. */
function appuyer(workers, patience) {
  const page = { rechargements: 0, reload() { page.rechargements++; } };
  return { page, fini: rechargerDerniereVersion(workers, page, patience) };
}

test('le bouton attend que la nouvelle version soit rangée, puis la charge', async () => {
  for (const [place, fin] of [['installing', 'activated'], ['waiting', 'activated'], ['installing', 'redundant']]) {
    const notre = inscription('installing', place);
    const { page, fini } = appuyer({ getRegistration: async () => notre });
    await plusTard();
    for (const etape of ['installed', 'activating']) { notre.devient(etape); await plusTard(); }
    assert.deepEqual([notre.vu.misesAJour, page.rechargements], [1, 0], 'page chargée avant que les fichiers soient là');
    notre.devient(fin);
    await plusTard();
    assert.equal(page.rechargements, 1, `${fin} : la page attend la limite de temps`);
    await fini;
    assert.equal(notre.vu.desinscrit, 0, 'sans son worker, la page vient du cache du navigateur');
  }
});

test('le bouton recharge toujours : rien de neuf, pas de réseau, pas de service worker', async () => {
  const horsLigne = { ...inscription(), update: async () => { throw new TypeError('Failed to fetch'); } };
  const cas = {
    'rien de neuf': { getRegistration: async () => inscription() },
    'déjà actif': { getRegistration: async () => inscription('activated') },
    'pas de réseau': { getRegistration: async () => horsLigne },
    'pas encore de worker': { getRegistration: async () => undefined },
    'service workers bloqués': { getRegistration: async () => { throw new Error('SecurityError'); } },
    'service workers inconnus': null
  };
  for (const [nom, workers] of Object.entries(cas)) {
    const { page, fini } = appuyer(workers);
    await fini;
    assert.equal(page.rechargements, 1, nom);
  }
  assert.equal(horsLigne.vu.desinscrit, 0, 'hors ligne, la copie enregistrée doit se rouvrir');
});

test('le bouton n’attend pas un serveur qui ne répond plus', { timeout: 5000 }, async () => {
  const jamais = new Promise(() => {});
  const bloques = {
    'sw.js': { ...inscription(), update: () => jamais },
    'un fichier de la nouvelle version': inscription('installing')
  };
  for (const [nom, notre] of Object.entries(bloques)) {
    const { page, fini } = appuyer({ getRegistration: async () => notre }, 20);
    await fini;
    assert.equal(page.rechargements, 1, nom);
  }
});

test('le bouton s’en sert, et aucun script de la page ne touche aux workers ou aux caches du site', () => {
  const js = new URL('../js/', import.meta.url);
  const lire = (nom) => readFileSync(new URL(nom, js), 'utf8');
  assert.ok(lire('app.js').includes("$('recharger').addEventListener('click', () => rechargerDerniereVersion());"));
  for (const nom of readdirSync(js).filter((n) => n.endsWith('.js'))) {
    assert.doesNotMatch(lire(nom), /getRegistrations|\.unregister\(|\bcaches\b/, `js/${nom} : les autres applications les partagent`);
  }
});
