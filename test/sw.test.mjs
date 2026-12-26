// Service worker : sw.js tourne ici contre des doublures. Toutes les applications du site
// partagent une origine, donc leurs caches : une mise à jour ne supprime que les siens.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const CACHE = sw.match(/const CACHE = '([^']+)';/)[1];

/** Joue une étape de sw.js. `noms` : les caches déjà présents sur l'origine. */
async function jouer(type, { noms = [], evenement = {} } = {}) {
  const ecouteurs = {};
  const vu = { ajoutes: [], demandes: [], reprises: 0, noms: new Set(noms) };
  runInNewContext(sw, {
    self: {
      addEventListener: (nom, fn) => { ecouteurs[nom] = fn; },
      skipWaiting: () => { vu.reprises++; },
      clients: { claim: () => {} },
      location: { origin: 'https://x.test' }
    },
    caches: {
      open: async () => ({ addAll: async (requetes) => { vu.ajoutes = requetes; } }),
      match: async () => undefined,
      keys: async () => [...vu.noms],
      delete: async (nom) => vu.noms.delete(nom)
    },
    URL,
    fetch: async (_requete, init) => { vu.demandes.push(init?.cache); return { ok: false }; },
    Request: class { constructor(url, init) { this.url = url; this.cache = init?.cache; } }
  });
  let fini;
  const attendre = (p) => { fini = p; };
  ecouteurs[type]({ ...evenement, waitUntil: attendre, respondWith: attendre });
  await fini;
  return vu;
}

test('rien n’est rangé sans demander au serveur', async () => {
  const { ajoutes, reprises } = await jouer('install');
  assert.equal(reprises, 1, 'le bouton « Recharger » attend une version qui prend la main tout de suite');
  assert.ok(ajoutes.length > 20, 'la coque n’a pas été lue');
  for (const r of ajoutes) assert.equal(r.cache, 'reload', `${r.url ?? r} peut venir du cache du navigateur`);

  const { demandes } = await jouer('fetch', { evenement: { request: { method: 'GET', url: 'https://x.test/?x=1' } } });
  assert.deepEqual(demandes, ['no-cache'], 'une page hors de COQUE est rangée sans demander au serveur');
});

/** Caches des autres applications de l'origine, et un nom qui contient le nôtre. */
const AUTRES = [
  'flash-v8', 'racc-v5', 'fach-v5', 'dp-v3', 'arcade-v4',
  'physique-flash-v3', 'english-flash-v3', 'my-deonto-flash-v1'
];

test('une mise à jour supprime nos anciens caches et aucun autre', async () => {
  const anciens = ['deonto-flash-2026.08.28.1', 'deonto-flash-2026.09.07.3'];
  const { noms } = await jouer('activate', { noms: [...AUTRES, ...anciens, CACHE] });
  assert.deepEqual([...noms], [...AUTRES, CACHE]);
});
