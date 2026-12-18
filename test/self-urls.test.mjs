// Self-URLs. The repo was renamed DEONTO-FLASH and GitHub Pages paths are
// case-sensitive: /deonto-flash/ is a 404 for crawlers, curl and og:image
// consumers (the redirect stub at the old path needs JavaScript). Every reference
// to the site or the repo must spell the name exactly as GitHub serves it.

import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const NOM = 'DEONTO-FLASH';
const BASE = `https://fschmutz.github.io/${NOM}/`;

// Any spelling of the repo name, in a Pages URL, a github.com URL or a
// root-absolute path; group 1 is the name as written.
const MOTIF = /(?:github\.io\/|github\.com\/fschmutz\/|["'(]\/)(deonto-flash)(?=[/"')#?\s]|$)/gim;

export function mauvaisesReferences(texte) {
  const trouvees = [];
  for (const m of texte.matchAll(MOTIF)) {
    if (m[1] !== NOM) trouvees.push(m[0]);
  }
  return trouvees;
}

test('le détecteur refuse toute autre casse du nom', () => {
  for (const mauvais of [
    'https://fschmutz.github.io/deonto-flash/',
    'https://fschmutz.github.io/deonto-flash',
    'https://fschmutz.github.io/Deonto-Flash/assets/og.png',
    'https://github.com/fschmutz/deonto-flash/wiki',
    'https://github.com/fschmutz/deonto-flash)',
    '<link href="/deonto-flash/css/app.css">',
    "url('/deonto-flash/fonts/x.woff2')"
  ]) {
    assert.equal(mauvaisesReferences(mauvais).length, 1, mauvais);
  }
  for (const bon of [
    BASE,
    'https://github.com/fschmutz/DEONTO-FLASH/wiki',
    '<link href="/DEONTO-FLASH/css/app.css">',
    "localStorage.getItem('deonto-flash:v1')",
    "const CACHE = 'deonto-flash-2026.08.28.1';",
    '"name": "deonto-flash"'
  ]) {
    assert.deepEqual(mauvaisesReferences(bon), [], bon);
  }
});

test('aucun fichier suivi ne référence le site ou le dépôt sous une autre casse', () => {
  const fichiers = execFileSync('git', ['ls-files', '-z'], { cwd: RACINE, encoding: 'utf8' })
    .split('\0')
    .filter((f) => /\.(html|md|mjs|js|css|json|webmanifest|ya?ml|py|txt)$/.test(f))
    // This file holds the wrong spellings on purpose, as detector fixtures.
    .filter((f) => f !== 'test/self-urls.test.mjs');
  assert.ok(fichiers.length > 10, 'git ls-files a trouvé trop peu de fichiers');
  const fautes = [];
  for (const f of fichiers) {
    const texte = readFileSync(join(RACINE, f), 'utf8');
    for (const r of mauvaisesReferences(texte)) fautes.push(`${f}: ${r}`);
  }
  assert.deepEqual(fautes, []);
});

test('index.html annonce l’adresse réelle du site', () => {
  const html = readFileSync(join(RACINE, 'index.html'), 'utf8');
  assert.match(html, new RegExp(`<link rel="canonical" href="${BASE}">`));
  assert.match(html, new RegExp(`<meta property="og:url" content="${BASE}">`));
  for (const m of html.matchAll(/content="(https:\/\/fschmutz\.github\.io\/[^"]+)"/g)) {
    assert.ok(m[1].startsWith(BASE), m[1]);
    const local = m[1].slice(BASE.length);
    if (local) assert.ok(existsSync(join(RACINE, local)), `${m[1]} absent du dépôt`);
  }
});

test('404.html charge ses ressources sous le vrai chemin, et elles existent', () => {
  const html = readFileSync(join(RACINE, '404.html'), 'utf8');
  const absolus = [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]);
  assert.ok(absolus.length >= 3, 'la 404 doit charger ses styles et pointer vers l’accueil');
  for (const chemin of absolus) {
    assert.ok(chemin.startsWith(`/${NOM}/`), chemin);
    const local = chemin.slice(NOM.length + 2);
    if (local) assert.ok(existsSync(join(RACINE, local)), `${chemin} absent du dépôt`);
  }
});
